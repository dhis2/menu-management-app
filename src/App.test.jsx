import { CustomDataProvider } from '@dhis2/app-runtime'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import App from './App.jsx'
import { MAX_TOP_APPS_COUNT } from './constants.js'

const mockShowSuccess = jest.fn()
const mockShowError = jest.fn()
// What useConfig returns. Set by each test's setup, so a version never leaks
// into the next test.
let mockConfig

const makeConfig = (minor) => ({
    baseUrl: '..',
    apiVersion: minor,
    serverVersion: { major: 2, minor, patch: 0 },
})

// CustomDataProvider has no alerts provider and AlertsProvider is not
// re-exported, so the hook is mocked and its `show` calls are checked.
jest.mock('@dhis2/app-runtime', () => ({
    ...jest.requireActual('@dhis2/app-runtime'),
    useConfig: () => mockConfig,
    useAlert: jest.fn((message, options) => ({
        show: options?.critical ? mockShowError : mockShowSuccess,
    })),
}))

const makeApps = (count) =>
    Array.from({ length: count }, (_, i) => ({
        name: `app-${i + 1}`,
        displayName: `App ${i + 1}`,
        icon: `icons/app-${i + 1}.png`,
        defaultAction: `apps/app-${i + 1}`,
    }))

const httpError = (status) =>
    Object.assign(new Error(`HTTP ${status}`), {
        details: { httpStatusCode: status },
    })

// What app-runtime throws when the error has no JSON body (e.g. a proxy
// answers): the status is only in the message.
const bodylessHttpError = (status) =>
    Object.assign(
        new Error(`An unknown error occurred - Not Found (${status})`),
        { details: {} }
    )

const COUNT_RESOURCE = 'userDataStore/global-shell/topAppsCount'

// `count`: reading the saved size. `{ value }` is the stored JSON, `{ status }`
// an HTTP error (404 = never saved), `bodyless` an error without a JSON body.
// `store`: writing the size, called with the request type.
// `minor`: the server's minor version; 42 has Top apps.
const setup = async ({
    appCount = 10,
    menu,
    count = { status: 404 },
    store,
    minor = 42,
} = {}) => {
    mockConfig = makeConfig(minor)
    const menuCalls = []
    const storeCalls = []
    const countReads = []
    const data = {
        [COUNT_RESOURCE]: (type, query) => {
            if (type === 'read') {
                countReads.push(query)
                if (count.status) {
                    throw count.bodyless
                        ? bodylessHttpError(count.status)
                        : httpError(count.status)
                }
                return count.value
            }
            storeCalls.push({ type, data: query.data })
            return store ? store(type, query) : {}
        },
        'action::menu/getModules': () => {
            if (appCount === 'error') {
                throw new Error('Could not load')
            }
            return { modules: makeApps(appCount) }
        },
        menu: (type, query) => {
            menuCalls.push(query.data)
            return menu ? menu(type, query) : {}
        },
    }
    const user = userEvent.setup()
    const view = render(
        <CustomDataProvider data={data} options={{ loadForever: false }}>
            <App />
        </CustomDataProvider>
    )
    const countFails = minor >= 42 && count.status && count.status !== 404
    if (appCount !== 'error' && !countFails) {
        await screen.findByRole('button', { name: 'App 1' })
    }
    return { user, menuCalls, storeCalls, countReads, ...view }
}

const app = (name, group) =>
    within(screen.getByRole('list', { name: group })).getByRole('button', {
        name,
    })

// jsdom has no CSS modules, so the toolbar's open state is read from its
// attribute.
const toolbarIsOpen = () =>
    document
        .querySelector('[data-test="menu-editor-toolbar"]')
        .getAttribute('data-open') === 'true'

const saveButton = () => screen.getByRole('button', { name: 'Save' })
const discardButton = () =>
    screen.getByRole('button', { name: 'Discard changes' })
const pageTitle = () =>
    screen.getByRole('heading', { level: 1, name: 'Menu Management' })

// A cancelled beforeunload makes the browser ask before a reload or close.
const warnsOnLeave = () => {
    const event = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(event)
    return event.defaultPrevented
}

// Moves App 8 down and App 9 up: the size stays, the order of the two swaps.
const changeOrder = async (user) => {
    await user.dblClick(app('App 8', 'Top apps'))
    await user.dblClick(app('App 9', 'All other apps'))
}

// app-runtime logs failed queries. Those the tests cause on purpose are
// silenced; every other error still comes through.
const expectedErrors = /HTTP \d+|Could not load|An unknown error occurred/
beforeEach(() => {
    jest.clearAllMocks()
    const { error } = console
    jest.spyOn(console, 'error').mockImplementation((...args) => {
        if (!expectedErrors.test(String(args[0]))) {
            error(...args)
        }
    })
})

afterEach(() => {
    jest.restoreAllMocks()
})

describe('loading', () => {
    it('shows the apps in two groups, 8 in Top apps by default', async () => {
        await setup({ appCount: 10 })

        const top = screen.getByRole('list', { name: 'Top apps' })
        const other = screen.getByRole('list', { name: 'All other apps' })
        expect(within(top).getAllByRole('button')).toHaveLength(8)
        expect(within(other).getAllByRole('button')).toHaveLength(2)
        expect(app('App 1', 'Top apps')).toBeInTheDocument()
        expect(app('App 9', 'All other apps')).toBeInTheDocument()
        expect(toolbarIsOpen()).toBe(false)
    })

    it('sizes Top apps from the saved count', async () => {
        await setup({ count: { value: 5 } })

        expect(
            within(screen.getByRole('list', { name: 'Top apps' })).getAllByRole(
                'button'
            )
        ).toHaveLength(5)
        expect(app('App 1', 'Top apps')).toBeInTheDocument()
        expect(toolbarIsOpen()).toBe(false)
    })

    // Only a missing key (404) means "never saved". Showing the default for any
    // other failure would let a Save overwrite the user's real size.
    it('shows the load error, and no editor, if the saved count cannot be read', async () => {
        const { storeCalls } = await setup({
            count: { status: 500 },
            appCount: 10,
        })

        expect(
            await screen.findByText(
                'Something went wrong whilst loading your apps'
            )
        ).toBeInTheDocument()
        expect(screen.queryByRole('list', { name: 'Top apps' })).toBeNull()
        expect(screen.queryByRole('button', { name: 'App 1' })).toBeNull()
        expect(storeCalls).toEqual([])
    })

    it('treats a 404 without a JSON body as "never saved" too', async () => {
        await setup({ count: { status: 404, bodyless: true } })

        expect(app('App 1', 'Top apps')).toBeInTheDocument()
        expect(
            screen.queryByText('Something went wrong whilst loading your apps')
        ).toBeNull()
    })

    it('shows a notice when the apps cannot be loaded', async () => {
        await setup({ appCount: 'error' })

        expect(
            await screen.findByText(
                'Something went wrong whilst loading your apps'
            )
        ).toBeInTheDocument()
    })
})

describe('moving with a double-click', () => {
    it('moves an app to the other group and keeps focus on it', async () => {
        const { user } = await setup()

        await user.dblClick(app('App 8', 'Top apps'))

        const moved = app('App 8', 'All other apps')
        expect(moved).toBeInTheDocument()
        expect(
            within(screen.getByRole('list', { name: 'Top apps' })).getAllByRole(
                'button'
            )
        ).toHaveLength(7)
        await waitFor(() => expect(moved).toHaveFocus())
        expect(toolbarIsOpen()).toBe(true)
    })

    it('does not move an app into a full Top apps', async () => {
        const last = `App ${MAX_TOP_APPS_COUNT}`
        const first = `App ${MAX_TOP_APPS_COUNT + 1}`
        const { user } = await setup({
            appCount: MAX_TOP_APPS_COUNT + 6,
            count: { value: MAX_TOP_APPS_COUNT },
        })

        await user.dblClick(app(first, 'All other apps'))

        expect(app(first, 'All other apps')).toBeInTheDocument()
        expect(app(last, 'Top apps')).toBeInTheDocument()
        expect(toolbarIsOpen()).toBe(false)

        await user.dblClick(app(last, 'Top apps'))
        await user.dblClick(app(first, 'All other apps'))
        expect(app(first, 'Top apps')).toBeInTheDocument()
    })
})

describe('saving', () => {
    it('saves the new order, then shows an alert and focuses the title', async () => {
        const { user, menuCalls, storeCalls } = await setup()
        await changeOrder(user)
        const focus = jest.spyOn(HTMLElement.prototype, 'focus')

        await user.click(saveButton())

        await waitFor(() => expect(mockShowSuccess).toHaveBeenCalledTimes(1))
        expect(menuCalls).toEqual([
            [
                'app-1',
                'app-2',
                'app-3',
                'app-4',
                'app-5',
                'app-6',
                'app-7',
                'app-9',
                'app-8',
                'app-10',
            ],
        ])
        expect(storeCalls).toEqual([])
        expect(toolbarIsOpen()).toBe(false)
        expect(pageTitle()).toHaveFocus()
        // The title is at the top: saving far down a long list stays there.
        expect(focus).toHaveBeenCalledWith({ preventScroll: true })
    })

    it('ignores a second Save while the toolbar closes', async () => {
        const { user, menuCalls } = await setup()
        await changeOrder(user)
        await user.click(saveButton())
        await waitFor(() => expect(mockShowSuccess).toHaveBeenCalledTimes(1))

        // The buttons are still in the DOM while the toolbar closes.
        await user.click(saveButton())

        expect(mockShowSuccess).toHaveBeenCalledTimes(1)
        expect(menuCalls).toHaveLength(1)
    })

    it('disables everything while saving', async () => {
        let finish
        const { user } = await setup({
            menu: () =>
                new Promise((resolve) => {
                    finish = resolve
                }),
        })
        await changeOrder(user)

        await user.click(saveButton())

        await waitFor(() => expect(discardButton()).toBeDisabled())
        expect(screen.getByRole('button', { name: /Saving/ })).toBeDisabled()
        const before = app('App 1', 'Top apps')
        expect(before).toHaveAttribute('aria-disabled', 'true')

        await user.dblClick(before)
        expect(app('App 1', 'Top apps')).toBeInTheDocument()

        finish({})
        await waitFor(() => expect(mockShowSuccess).toHaveBeenCalled())
    })
})

describe('saving the size of Top apps', () => {
    it('sends only the size when the order did not change', async () => {
        // Moving the app on the boundary changes the size, not the order.
        const { user, menuCalls, storeCalls } = await setup({
            count: { value: 8 },
        })
        await user.dblClick(app('App 8', 'Top apps'))

        await user.click(saveButton())

        await waitFor(() => expect(mockShowSuccess).toHaveBeenCalledTimes(1))
        expect(menuCalls).toEqual([])
        expect(storeCalls).toEqual([{ type: 'replace', data: 7 }])
        expect(toolbarIsOpen()).toBe(false)
    })

    it('keeps the toolbar and retries only the size after a partial failure', async () => {
        let failing = true
        const { user, menuCalls, storeCalls } = await setup({
            count: { value: 8 },
            store: () => {
                if (failing) {
                    throw new Error('Datastore is down')
                }
                return {}
            },
        })
        // A new order, and Top apps one smaller.
        await changeOrder(user)
        await user.dblClick(app('App 9', 'Top apps'))

        await user.click(saveButton())

        await waitFor(() =>
            expect(mockShowError).toHaveBeenCalledWith(
                expect.stringContaining('Datastore is down')
            )
        )
        expect(mockShowSuccess).not.toHaveBeenCalled()
        expect(menuCalls).toHaveLength(1)
        expect(toolbarIsOpen()).toBe(true)
        // The size is still unsaved, so leaving still warns.
        expect(warnsOnLeave()).toBe(true)

        failing = false
        await user.click(saveButton())

        await waitFor(() => expect(mockShowSuccess).toHaveBeenCalledTimes(1))
        // The order is not sent a second time.
        expect(menuCalls).toHaveLength(1)
        expect(storeCalls).toEqual([
            { type: 'replace', data: 7 },
            { type: 'replace', data: 7 },
        ])
        expect(toolbarIsOpen()).toBe(false)
    })

    it('commits nothing and skips the size when the order fails', async () => {
        const { user, menuCalls, storeCalls } = await setup({
            count: { value: 8 },
            menu: () => {
                throw new Error('Server says no')
            },
        })
        await user.dblClick(app('App 7', 'Top apps'))
        await user.dblClick(app('App 9', 'All other apps'))
        await user.dblClick(app('App 6', 'Top apps'))

        await user.click(saveButton())

        await waitFor(() =>
            expect(mockShowError).toHaveBeenCalledWith(
                expect.stringContaining('Server says no')
            )
        )
        expect(menuCalls).toHaveLength(1)
        expect(storeCalls).toEqual([])
        expect(mockShowSuccess).not.toHaveBeenCalled()
        expect(toolbarIsOpen()).toBe(true)
        expect(saveButton()).toBeEnabled()
    })
})

describe('discarding', () => {
    it('restores the order and the size, and focuses the title', async () => {
        const { user, menuCalls, storeCalls } = await setup({
            count: { value: 5 },
        })
        await user.dblClick(app('App 5', 'Top apps'))
        await user.dblClick(app('App 6', 'All other apps'))
        expect(app('App 6', 'Top apps')).toBeInTheDocument()

        await user.click(discardButton())

        expect(app('App 5', 'Top apps')).toBeInTheDocument()
        expect(app('App 6', 'All other apps')).toBeInTheDocument()
        expect(toolbarIsOpen()).toBe(false)
        expect(pageTitle()).toHaveFocus()
        expect(menuCalls).toEqual([])
        expect(storeCalls).toEqual([])
    })
})

describe('leaving the page', () => {
    it('warns only while there are unsaved changes', async () => {
        const { user } = await setup()
        expect(warnsOnLeave()).toBe(false)

        await user.dblClick(app('App 8', 'Top apps'))
        expect(warnsOnLeave()).toBe(true)

        await user.click(discardButton())
        expect(warnsOnLeave()).toBe(false)
    })

    it('stops warning once the changes are saved', async () => {
        const { user } = await setup()
        await user.dblClick(app('App 8', 'Top apps'))

        await user.click(saveButton())

        await waitFor(() => expect(mockShowSuccess).toHaveBeenCalledTimes(1))
        expect(warnsOnLeave()).toBe(false)
    })
})

describe('screen reader instructions', () => {
    // dnd-kit points every app at its own English text through
    // aria-describedby unless it is given another.
    const instructionsOf = (button) =>
        document.getElementById(button.getAttribute('aria-describedby'))
            .textContent

    it.each([
        [42, 'Top apps'],
        [41, 'Your apps'],
    ])('are in the project language (v%i)', async (minor, group) => {
        await setup({ minor })

        const text = instructionsOf(app('App 1', group))

        expect(text).toMatch(/^Press Space or Enter to pick up an app\./)
        expect(text).not.toContain('draggable')
    })

    it('do not mention Top apps without it (v41)', async () => {
        await setup({ minor: 41 })

        expect(instructionsOf(app('App 1', 'Your apps'))).not.toContain(
            'Top apps'
        )
    })
})

describe('v41, without Top apps', () => {
    it('shows one grid of every app, which a double-click leaves alone', async () => {
        const { user, countReads } = await setup({ minor: 41 })

        expect(
            screen.queryByRole('heading', { name: 'Top apps' })
        ).not.toBeInTheDocument()
        expect(
            screen.queryByRole('heading', { name: 'All other apps' })
        ).not.toBeInTheDocument()
        expect(
            within(
                screen.getByRole('list', { name: 'Your apps' })
            ).getAllByRole('button')
        ).toHaveLength(10)
        expect(
            screen.getByText('Drag apps to reorder them.')
        ).toBeInTheDocument()

        await user.dblClick(app('App 10', 'Your apps'))

        expect(app('App 10', 'Your apps')).toBeInTheDocument()
        expect(toolbarIsOpen()).toBe(false)
        expect(countReads).toEqual([])
    })
})
