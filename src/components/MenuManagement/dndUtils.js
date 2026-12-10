import { KeyboardCode } from '@dnd-kit/core'
import {
    GROUP_OTHER,
    GROUP_TOP,
    canCrossGroup,
    getGroupOf,
} from './menuReducer.js'

// Droppable ids of the groups' empty space, as opposed to app ids.
export const ZONE_TOP = '__zone-top__'
export const ZONE_OTHER = '__zone-other__'

export const ZONE_BY_GROUP = {
    [GROUP_TOP]: ZONE_TOP,
    [GROUP_OTHER]: ZONE_OTHER,
}
// A Map, not an object: an app is named by its `name`, which could be
// 'constructor' or another key an object inherits.
const GROUP_BY_ZONE = new Map([
    [ZONE_TOP, GROUP_TOP],
    [ZONE_OTHER, GROUP_OTHER],
])

export const isZone = (id) => GROUP_BY_ZONE.has(id)

/** The group of an app or of a zone, or null for an unknown id. */
export const getGroupOfId = (state, id) =>
    GROUP_BY_ZONE.get(id) ?? getGroupOf(state, id)

/**
 * onDragOver: should the dragged app jump into the group it is over?
 * `recentlyMoved` guards against ping-pong: a jump reflows both groups, and
 * the stale `over` of the next event would throw the app back.
 */
export const shouldCrossGroup = (
    state,
    { activeId, overId, recentlyMoved }
) => {
    if (!overId || recentlyMoved) {
        return false
    }
    const from = getGroupOfId(state, activeId)
    const to = getGroupOfId(state, overId)
    if (!from || !to || from === to) {
        return false
    }
    return canCrossGroup(state, from)
}

/**
 * Keyboard: what an arrow key does once it can no longer move the app inside
 * its group. Down from Top apps enters Other apps, Up from Other apps enters
 * Top apps. Returns the group to enter, or null if there is nothing to do or
 * the crossing is refused.
 */
export const getKeyboardCrossTarget = (state, group, key) => {
    const crossesOut =
        (key === KeyboardCode.Down && group === GROUP_TOP) ||
        (key === KeyboardCode.Up && group === GROUP_OTHER)
    if (!crossesOut || !canCrossGroup(state, group)) {
        return null
    }
    return group === GROUP_TOP ? GROUP_OTHER : GROUP_TOP
}

/**
 * Top-left corner of the cell the next app added to Top apps will occupy: the
 * next column of the last row, or the first column of a new row.
 */
export const getNextTopSlot = ({ first, last, count, columns, gapX, gapY }) =>
    count % columns === 0
        ? { left: first.left, top: last.bottom + gapY }
        : { left: last.right + gapX, top: last.top }
