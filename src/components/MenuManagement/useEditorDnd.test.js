import { act, renderHook } from '@testing-library/react'
import { useReducer } from 'react'
import { ZONE_OTHER } from './dndUtils.js'
import { init, reducer } from './menuReducer.js'
import { useEditorDnd } from './useEditorDnd.js'

const order = ['a', 'b', 'c', 'd', 'e']

// The hook with a real reducer behind it, as MenuEditorView has.
const renderEditorDnd = () =>
    renderHook(() => {
        const [state, dispatch] = useReducer(
            reducer,
            { order, topCount: 3 },
            init
        )
        const dnd = useEditorDnd({ state, dispatch, saving: false })
        return { dnd, state, dispatch }
    })

// The drag handlers dnd-kit calls, driven directly: there is no layout in jsdom
// for a real drag. Each call is read from the latest render, as dnd-kit does.
describe('useEditorDnd drag', () => {
    const KEYBOARD = { type: 'keydown' }
    const POINTER = { type: 'pointerdown' }

    const drag = (result) => ({
        start: (id, activatorEvent) =>
            act(() =>
                result.current.dnd.dndContextProps.onDragStart({
                    active: { id },
                    activatorEvent,
                })
            ),
        over: (id, overId) =>
            act(() =>
                result.current.dnd.dndContextProps.onDragOver({
                    active: { id },
                    over: { id: overId },
                })
            ),
        end: (id, overId) =>
            act(() =>
                result.current.dnd.dndContextProps.onDragEnd({
                    active: { id },
                    over: { id: overId },
                })
            ),
        cancel: () =>
            act(() => result.current.dnd.dndContextProps.onDragCancel()),
    })

    it('puts the order and the size back when the drag is cancelled', () => {
        const { result } = renderEditorDnd()
        const { start, over, cancel } = drag(result)

        start('a', KEYBOARD)
        over('a', ZONE_OTHER)
        // The crossing is applied live: a is at the start of Other apps.
        expect(result.current.state.topCount).toBe(2)
        expect(result.current.state.order).toEqual(['b', 'c', 'a', 'd', 'e'])
        cancel()

        expect(result.current.state.topCount).toBe(3)
        expect(result.current.state.order).toEqual(order)
        expect(result.current.dnd.activeId).toBeNull()
    })

    // After a keyboard crossing the layout has shifted under the cursor, so the
    // `over` it reports is stale: dropping means "at the boundary", where the
    // app already is. A pointer drop is where the pointer is.
    it('drops a keyboard crossing at the boundary, and a pointer one where it is', () => {
        const crossAndDrop = (activatorEvent) => {
            const { result } = renderEditorDnd()
            const { start, over, end } = drag(result)
            start('a', activatorEvent)
            over('a', ZONE_OTHER)
            end('a', 'd')
            return result.current.state.order
        }

        expect(crossAndDrop(KEYBOARD)).toEqual(['b', 'c', 'a', 'd', 'e'])
        expect(crossAndDrop(POINTER)).toEqual(['b', 'c', 'd', 'a', 'e'])
    })

    // The app's button remounts in the other group's list, which drops focus
    // to the page. A keyboard drag has nothing else to find its place by.
    describe('focus after a crossing', () => {
        let button

        beforeEach(() => {
            button = document.createElement('button')
            button.dataset.appName = 'a'
            document.body.appendChild(button)
        })

        afterEach(() => button.remove())

        it('goes back to the app in a keyboard drag', () => {
            const { result } = renderEditorDnd()
            const { start, over } = drag(result)

            start('a', KEYBOARD)
            over('a', ZONE_OTHER)

            expect(button).toHaveFocus()
        })

        it('is left alone in a pointer drag', () => {
            const { result } = renderEditorDnd()
            const { start, over } = drag(result)

            start('a', POINTER)
            over('a', ZONE_OTHER)

            expect(button).not.toHaveFocus()
        })
    })
})
