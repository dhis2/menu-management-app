import { arrayMove } from '@dnd-kit/sortable'
import { MAX_TOP_APPS_COUNT } from '../../constants.js'

export const GROUP_TOP = 'top'
export const GROUP_OTHER = 'other'

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

const sameOrder = (a, b) =>
    a === b || (a.length === b.length && a.every((name, i) => name === b[i]))

/**
 * Builds the initial state. `topCount` is clamped to 1..order.length (at most
 * MAX_TOP_APPS_COUNT). `order` is never empty in practice: it always holds
 * this app itself.
 *
 * Without Top apps (`grouped` false, v41) `topCount` is ignored: the one group
 * holds every app.
 */
// VERSION-TOGGLE: drop `grouped` when 42 is the lowest supported version
export const init = ({ order, topCount, grouped = true }) => {
    const clamped = grouped
        ? clamp(topCount, 1, Math.min(order.length, MAX_TOP_APPS_COUNT))
        : order.length
    return {
        order,
        topCount: clamped,
        grouped,
        baseline: { order, topCount: clamped },
    }
}

export const getGroupOf = ({ order, topCount }, name) => {
    const index = order.indexOf(name)
    if (index === -1) {
        return null
    }
    return index < topCount ? GROUP_TOP : GROUP_OTHER
}

/**
 * Whether an app in `fromGroup` may move to the other group: Top apps is never
 * emptied and never grows past MAX_TOP_APPS_COUNT. Nothing crosses in v41.
 */
export const canCrossGroup = ({ grouped, topCount }, fromGroup) =>
    grouped &&
    (fromGroup === GROUP_TOP ? topCount > 1 : topCount < MAX_TOP_APPS_COUNT)

export const getGroups = ({ order, topCount }) => ({
    top: order.slice(0, topCount),
    other: order.slice(topCount),
})

export const hasOrderChanged = ({ order, baseline }) =>
    !sameOrder(order, baseline.order)

export const hasTopCountChanged = ({ topCount, baseline }) =>
    topCount !== baseline.topCount

export const isDirty = (state) =>
    hasOrderChanged(state) || hasTopCountChanged(state)

const moveToOtherGroup = (state, name) => {
    const group = getGroupOf(state, name)
    if (!group || !canCrossGroup(state, group)) {
        return state
    }
    const { order, topCount } = state
    const index = order.indexOf(name)

    if (group === GROUP_TOP) {
        // The app becomes the first one of Other apps: right at the boundary.
        return {
            ...state,
            order: arrayMove(order, index, topCount - 1),
            topCount: topCount - 1,
        }
    }
    // The app becomes the last one of Top apps: right at the boundary.
    return {
        ...state,
        order: arrayMove(order, index, topCount),
        topCount: topCount + 1,
    }
}

export const reducer = (state, action) => {
    switch (action.type) {
        case 'MOVE': {
            const { active, over } = action
            const group = getGroupOf(state, active)
            if (
                !group ||
                group !== getGroupOf(state, over) ||
                active === over
            ) {
                return state
            }
            return {
                ...state,
                order: arrayMove(
                    state.order,
                    state.order.indexOf(active),
                    state.order.indexOf(over)
                ),
            }
        }
        case 'MOVE_TO_OTHER_GROUP':
            return moveToOtherGroup(state, action.name)
        case 'RESTORE':
            return {
                ...state,
                order: action.snapshot.order,
                topCount: action.snapshot.topCount,
            }
        case 'COMMIT': {
            const { order, topCount } = action.payload
            return {
                ...state,
                baseline: {
                    order: order ?? state.baseline.order,
                    topCount: topCount ?? state.baseline.topCount,
                },
            }
        }
        default:
            return state
    }
}
