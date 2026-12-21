import {
    KeyboardCode,
    closestCorners,
    getClientRect,
    pointerWithin,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import {
    ZONE_BY_GROUP,
    ZONE_OTHER,
    getGroupOfId,
    getKeyboardCrossTarget,
    getNextTopSlot,
    isZone,
} from './dndUtils.js'
import { GROUP_TOP, getGroupOf, getGroups } from './menuReducer.js'

// What the editor's drag and drop needs from the live layout: collisions,
// keyboard targets, measuring.

const ARROW_KEYS = new Set([
    KeyboardCode.Up,
    KeyboardCode.Down,
    KeyboardCode.Left,
    KeyboardCode.Right,
])

export const findAppButton = (name) =>
    document.querySelector(`[data-app-name="${CSS.escape(name)}"]`)

const getItemRect = (name) => {
    const node = findAppButton(name)?.closest('li')
    return node ? getClientRect(node) : null
}

const measureNextTopSlot = (topNames) => {
    const grid = findAppButton(topNames[0])?.closest('ol')
    const first = getItemRect(topNames[0])
    const last = getItemRect(topNames[topNames.length - 1])
    if (!grid || !first || !last) {
        return null
    }
    const style = getComputedStyle(grid)
    return getNextTopSlot({
        first,
        last,
        count: topNames.length,
        columns: style.gridTemplateColumns.split(' ').length,
        gapX: Number.parseFloat(style.columnGap) || 0,
        gapY: Number.parseFloat(style.rowGap) || 0,
    })
}

// Prefers the app under the pointer, then the group's zone, then the nearest
// app. A keyboard drag has no pointer, so the dragged app's top-left corner
// stands in for it.
//
// `forcedOverRef` is the group the keyboard is crossing into: the app is
// parked on its next slot, which may not exist yet (a new grid row), so the
// group itself is reported as `over`.
//
// A pointer in a gap inside the app's own group hits only that group's zone,
// which leaves sortable's `overIndex` invalid (apps snap back, a drop does
// nothing): the nearest app of the group is used instead.
export const createCollisionDetection = (forcedOverRef, stateRef) => (args) => {
    if (forcedOverRef.current) {
        return [{ id: forcedOverRef.current }]
    }
    const { pointerCoordinates, collisionRect } = args
    const hits = pointerWithin(
        pointerCoordinates || !collisionRect
            ? args
            : {
                  ...args,
                  pointerCoordinates: {
                      x: collisionRect.left + 2,
                      y: collisionRect.top + 2,
                  },
              }
    )
    const apps = hits.filter(({ id }) => !isZone(id))
    if (apps.length) {
        return apps
    }
    if (hits.length) {
        const state = stateRef.current
        const group = getGroupOfId(state, args.active.id)
        if (group && getGroupOfId(state, hits[0].id) === group) {
            const ownApps = new Set(getGroups(state)[group])
            const droppableContainers = args.droppableContainers.filter(
                ({ id }) => ownApps.has(id)
            )
            if (droppableContainers.length) {
                return closestCorners({ ...args, droppableContainers })
            }
        }
        return hits
    }
    return closestCorners(args)
}

// sortableKeyboardCoordinates picks by geometry, which across the grid/list
// boundary lands on whichever app is nearest. Moves stay inside the app's
// group, and crossing is explicit (see getKeyboardCrossTarget).
//
// `freshCrossRef`: a crossing just happened, so `over` is stale and the next
// key press measures from the app itself.
export const createKeyboardCoordinates =
    ({ stateRef, forcedOverRef, freshCrossRef }) =>
    (event, args) => {
        const { context } = args
        const { active, droppableContainers } = context
        if (!active || !ARROW_KEYS.has(event.code)) {
            return sortableKeyboardCoordinates(event, args)
        }
        forcedOverRef.current = null
        const current = stateRef.current
        const groups = getGroups(current)
        const group = getGroupOf(current, active.id)
        const inGroupIds = new Set(groups[group])

        let { collisionRect } = context
        if (freshCrossRef.current) {
            collisionRect = getItemRect(active.id) ?? collisionRect
        }

        const sameGroup = {
            getEnabled: () =>
                droppableContainers
                    .getEnabled()
                    .filter(({ id }) => inGroupIds.has(id)),
            get: (id) => droppableContainers.get(id),
        }
        const inGroup = sortableKeyboardCoordinates(event, {
            ...args,
            context: {
                ...context,
                collisionRect,
                droppableContainers: sameGroup,
            },
        })
        if (inGroup) {
            freshCrossRef.current = false
            return inGroup
        }

        const target = getKeyboardCrossTarget(current, group, event.code)
        if (!target) {
            return undefined
        }

        // Park the overlay where the app will sit, so nothing jumps on drop.
        let rect
        forcedOverRef.current = ZONE_BY_GROUP[target]
        if (target === GROUP_TOP) {
            rect = measureNextTopSlot(groups.top)
        } else {
            rect = groups.other.length
                ? getItemRect(groups.other[0])
                : droppableContainers.get(ZONE_OTHER)?.rect.current
        }
        if (!rect) {
            forcedOverRef.current = null
            return undefined
        }
        // handleDragOver sets it again once the crossing is applied.
        freshCrossRef.current = false
        return { x: rect.left, y: rect.top }
    }
