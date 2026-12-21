import { MAX_TOP_APPS_COUNT } from '../../constants.js'
import { ZONE_TOP } from './dndUtils.js'
import {
    GROUP_OTHER,
    canCrossGroup,
    getGroupOf,
    getGroups,
    hasOrderChanged,
    hasTopCountChanged,
    init,
    isDirty,
    reducer,
} from './menuReducer.js'

const names = ['a', 'b', 'c', 'd', 'e']
const make = (topCount = 2) => init({ order: names, topCount })

// More apps than Top apps can hold.
const many = Array.from(
    { length: MAX_TOP_APPS_COUNT + 6 },
    (_, i) => `app-${i}`
)
const makeMany = (topCount) => init({ order: many, topCount })

const move = (state, name) =>
    reducer(state, { type: 'MOVE_TO_OTHER_GROUP', name })
const commit = (state, payload) => reducer(state, { type: 'COMMIT', payload })

describe('init', () => {
    it('takes the order as the baseline and keeps a valid topCount', () => {
        const state = make(3)
        expect(state.order).toEqual(names)
        expect(state.baseline).toEqual({ order: names, topCount: 3 })
    })

    it('clamps topCount to 1..min(order.length, MAX_TOP_APPS_COUNT)', () => {
        expect(make(0).topCount).toBe(1)
        expect(make(50).baseline.topCount).toBe(5)
        expect(makeMany(30).topCount).toBe(MAX_TOP_APPS_COUNT)
    })

    it('puts every app in the one group without Top apps', () => {
        const state = init({ order: names, topCount: 2, grouped: false })
        expect(state.topCount).toBe(5)
        expect(getGroups(state).other).toEqual([])
    })
})

describe('selectors', () => {
    it('splits the order into groups and finds the group of an app', () => {
        const state = make(2)
        expect(getGroups(state)).toEqual({
            top: ['a', 'b'],
            other: ['c', 'd', 'e'],
        })
        expect(getGroupOf(state, 'b')).toBe('top')
        expect(getGroupOf(state, 'c')).toBe('other')
        expect(getGroupOf(state, 'zzz')).toBeNull()
    })
})

describe('MOVE', () => {
    it('reorders inside a group', () => {
        expect(
            reducer(make(3), { type: 'MOVE', active: 'a', over: 'c' }).order
        ).toEqual(['b', 'c', 'a', 'd', 'e'])
        expect(
            reducer(make(2), { type: 'MOVE', active: 'e', over: 'c' }).order
        ).toEqual(['a', 'b', 'e', 'c', 'd'])
    })

    it('is a no-op between groups, for the same or an unknown app, or a zone', () => {
        const state = make(2)
        const noop = (active, over) =>
            reducer(state, { type: 'MOVE', active, over })
        expect(noop('a', 'd')).toBe(state)
        expect(noop('d', 'a')).toBe(state)
        expect(noop('a', 'a')).toBe(state)
        expect(noop('x', 'a')).toBe(state)
        expect(noop('a', ZONE_TOP)).toBe(state)
    })
})

describe('MOVE_TO_OTHER_GROUP', () => {
    it('moves an app across, right at the boundary', () => {
        const down = move(make(3), 'a')
        expect(down.topCount).toBe(2)
        expect(down.order).toEqual(['b', 'c', 'a', 'd', 'e'])

        const up = move(make(2), 'e')
        expect(up.topCount).toBe(3)
        expect(up.order).toEqual(['a', 'b', 'e', 'c', 'd'])
    })

    it('refuses to empty Top apps', () => {
        const one = make(1)
        expect(move(one, 'a')).toBe(one)
    })

    it('refuses to grow Top apps past the maximum', () => {
        const full = makeMany(MAX_TOP_APPS_COUNT)
        expect(canCrossGroup(full, GROUP_OTHER)).toBe(false)
        expect(move(full, `app-${MAX_TOP_APPS_COUNT}`)).toBe(full)
    })

    it('ignores an unknown app', () => {
        const state = make(2)
        expect(move(state, 'x')).toBe(state)
    })

    it('still takes an app out of a full Top apps', () => {
        const state = move(makeMany(MAX_TOP_APPS_COUNT), 'app-0')
        expect(state.topCount).toBe(MAX_TOP_APPS_COUNT - 1)
        expect(canCrossGroup(state, GROUP_OTHER)).toBe(true)
    })

    it('does nothing without Top apps: there is one group', () => {
        const state = init({ order: names, topCount: 2, grouped: false })
        expect(move(state, 'a')).toBe(state)
    })
})

describe('isDirty', () => {
    it('is dirty after a reorder and clean again after moving it back', () => {
        let state = reducer(make(3), { type: 'MOVE', active: 'a', over: 'b' })
        expect(hasOrderChanged(state)).toBe(true)
        expect(hasTopCountChanged(state)).toBe(false)
        expect(isDirty(state)).toBe(true)
        state = reducer(state, { type: 'MOVE', active: 'a', over: 'b' })
        expect(isDirty(state)).toBe(false)
    })

    it('is dirty when only the size changed', () => {
        // Moving the boundary app across does not change the order.
        const state = move(make(3), 'c')
        expect(hasOrderChanged(state)).toBe(false)
        expect(hasTopCountChanged(state)).toBe(true)
        expect(isDirty(state)).toBe(true)
    })
})

describe('COMMIT', () => {
    it('commits the order and the size independently', () => {
        let dirty = reducer(make(2), { type: 'MOVE', active: 'a', over: 'b' })
        dirty = move(dirty, 'e')
        const { order, topCount } = dirty

        const orderOnly = commit(dirty, { order })
        expect(hasOrderChanged(orderOnly)).toBe(false)
        expect(hasTopCountChanged(orderOnly)).toBe(true)

        const sizeOnly = commit(dirty, { topCount })
        expect(hasOrderChanged(sizeOnly)).toBe(true)
        expect(hasTopCountChanged(sizeOnly)).toBe(false)

        expect(isDirty(commit(dirty, { order, topCount }))).toBe(false)
    })
})
