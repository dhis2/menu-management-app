import { MAX_TOP_APPS_COUNT } from '../../constants.js'
import {
    ZONE_OTHER,
    ZONE_TOP,
    getGroupOfId,
    getKeyboardCrossTarget,
    getNextTopSlot,
    isZone,
    shouldCrossGroup,
} from './dndUtils.js'
import { init } from './menuReducer.js'

// a, b in Top apps; c, d, e in Other apps.
const make = (topCount = 2) =>
    init({ order: ['a', 'b', 'c', 'd', 'e'], topCount })

// A Top apps that is full, with apps left over in Other apps.
const full = init({
    order: Array.from({ length: MAX_TOP_APPS_COUNT + 2 }, (_, i) => `a${i}`),
    topCount: MAX_TOP_APPS_COUNT,
})
const firstOther = `a${MAX_TOP_APPS_COUNT}`

describe('getGroupOfId', () => {
    it('resolves apps and zones', () => {
        const state = make(2)
        expect(getGroupOfId(state, 'a')).toBe('top')
        expect(getGroupOfId(state, 'd')).toBe('other')
        expect(getGroupOfId(state, ZONE_TOP)).toBe('top')
        expect(getGroupOfId(state, ZONE_OTHER)).toBe('other')
        expect(getGroupOfId(state, 'nope')).toBeNull()
    })
})

describe('isZone', () => {
    it('is true for the zones and false for an app', () => {
        expect(isZone(ZONE_TOP)).toBe(true)
        expect(isZone(ZONE_OTHER)).toBe(true)
        expect(isZone('a')).toBe(false)
    })
})

describe('shouldCrossGroup', () => {
    const crosses = (state, activeId, overId) =>
        shouldCrossGroup(state, { activeId, overId, recentlyMoved: false })

    it.each([
        // Over an app or the zone of the other group.
        ['a', 'd', true],
        ['a', ZONE_OTHER, true],
        ['d', 'a', true],
        ['d', ZONE_TOP, true],
        // Inside its own group.
        ['a', 'b', false],
        ['a', ZONE_TOP, false],
        // No over, or an unknown id.
        ['a', undefined, false],
        ['nope', 'd', false],
    ])('%s over %s: %p', (active, over, expected) => {
        expect(crosses(make(2), active, over)).toBe(expected)
    })

    // The way in is always open.
    it.each([
        ['a', 'd', false],
        ['a', ZONE_OTHER, false],
        ['d', 'a', true],
    ])(
        'never takes the last app out of Top apps: %s over %s: %p',
        (active, over, expected) => {
            expect(crosses(make(1), active, over)).toBe(expected)
        }
    )

    it.each([
        [firstOther, 'a0', false],
        [firstOther, ZONE_TOP, false],
        ['a0', firstOther, true],
    ])(
        'takes no app into a full Top apps, lets one out: %s over %s: %p',
        (active, over, expected) => {
            expect(crosses(full, active, over)).toBe(expected)
        }
    )

    it('does not bounce straight back (ping-pong guard)', () => {
        expect(
            shouldCrossGroup(make(2), {
                activeId: 'a',
                overId: 'd',
                recentlyMoved: true,
            })
        ).toBe(false)
    })
})

describe('getKeyboardCrossTarget', () => {
    it.each([
        ['top', 'ArrowDown', 'other'],
        ['other', 'ArrowUp', 'top'],
        ['top', 'ArrowUp', null],
        ['other', 'ArrowDown', null],
        ['top', 'ArrowRight', null],
        ['other', 'ArrowLeft', null],
    ])('from %s, %s: %p', (group, key, expected) => {
        expect(getKeyboardCrossTarget(make(2), group, key)).toBe(expected)
    })

    it.each(['ArrowDown', 'ArrowUp'])(
        'does not cross without Top apps: %s',
        (key) => {
            const state = init({
                order: ['a', 'b', 'c'],
                topCount: 1,
                grouped: false,
            })
            expect(getKeyboardCrossTarget(state, 'top', key)).toBeNull()
        }
    )

    it('does not take the last app out of Top apps, and lets one in', () => {
        expect(getKeyboardCrossTarget(make(1), 'top', 'ArrowDown')).toBeNull()
        expect(getKeyboardCrossTarget(make(1), 'other', 'ArrowUp')).toBe('top')
    })

    it('does not take an app into a full Top apps, and lets one out', () => {
        expect(getKeyboardCrossTarget(full, 'other', 'ArrowUp')).toBeNull()
        expect(getKeyboardCrossTarget(full, 'top', 'ArrowDown')).toBe('other')
    })
})

describe('getNextTopSlot', () => {
    const first = { left: 0, top: 0, right: 100, bottom: 80 }

    it('is the next column of the last row', () => {
        expect(
            getNextTopSlot({
                first,
                last: { left: 104, top: 0, right: 204, bottom: 80 },
                count: 2,
                columns: 4,
                gapX: 4,
                gapY: 4,
            })
        ).toEqual({ left: 208, top: 0 })
    })

    it('starts a new row when the last row is full', () => {
        expect(
            getNextTopSlot({
                first,
                last: { left: 312, top: 0, right: 412, bottom: 80 },
                count: 4,
                columns: 4,
                gapX: 4,
                gapY: 4,
            })
        ).toEqual({ left: 0, top: 84 })
    })
})
