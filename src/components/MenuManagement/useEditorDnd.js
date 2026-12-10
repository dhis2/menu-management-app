import {
    KeyboardSensor,
    MouseSensor,
    TouchSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core'
import { useLatestValue } from '@dnd-kit/utilities'
import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react'
import { getScreenReaderInstructions } from './announcements.js'
import {
    createCollisionDetection,
    createKeyboardCoordinates,
    findAppButton,
} from './dndGeometry.js'
import { shouldCrossGroup } from './dndUtils.js'
import { canCrossGroup, getGroupOf, isDirty } from './menuReducer.js'

// Module constants: useSensor memoizes on the options object. Without a
// distance every mousedown would start a drag and swallow the double-click.
const MOUSE_OPTIONS = { activationConstraint: { distance: 4 } }
const TOUCH_OPTIONS = { activationConstraint: { delay: 150, tolerance: 5 } }

// dnd-kit's own announcements are English-only, so they are switched off.
const NO_ANNOUNCEMENTS = {
    onDragStart: () => undefined,
    onDragOver: () => undefined,
    onDragEnd: () => undefined,
    onDragCancel: () => undefined,
}

// On <body> for a pointer drag (see SortableAppItem.module.css): a plain
// string, as it is set outside this tree.
const DRAGGING_BODY_CLASS = 'menu-editor-pointer-dragging'

/**
 * All the editor's drag and drop behaviour. Crossing between groups happens
 * live in onDragOver, so the target group opens a slot; the position inside
 * the group is settled in onDragEnd with a separate in-group MOVE.
 */
export const useEditorDnd = ({
    state,
    dispatch,
    saving,
    reducedMotion = false,
}) => {
    const stateRef = useLatestValue(state)

    const [activeId, setActiveId] = useState(null)
    const [keyboardDrag, setKeyboardDrag] = useState(false)
    const [overlaySize, setOverlaySize] = useState(null)
    // The toolbar opening mid-drag would push every app from under the
    // cursor, so its visibility is frozen during a drag.
    const [frozenDirty, setFrozenDirty] = useState(null)

    const startSnapshotRef = useRef(null)
    const keyboardRef = useRef(false)
    // A crossing just happened and `over` is stale (see dndGeometry.js).
    const freshCrossRef = useRef(false)
    // Until the frame after a crossing: its layout jump must not cross back.
    const recentlyMovedRef = useRef(false)
    const forcedOverRef = useRef(null)
    // The app remounts in the other group's list, so focus is put back on it.
    const pendingFocusRef = useRef(null)

    const collisionDetection = useMemo(
        () => createCollisionDetection(forcedOverRef, stateRef),
        [stateRef]
    )

    const keyboardCoordinates = useMemo(
        () =>
            createKeyboardCoordinates({
                stateRef,
                forcedOverRef,
                freshCrossRef,
            }),
        [stateRef]
    )

    const keyboardOptions = useMemo(
        () => ({
            coordinateGetter: keyboardCoordinates,
            scrollBehavior: reducedMotion ? 'auto' : 'smooth',
        }),
        [keyboardCoordinates, reducedMotion]
    )

    const sensors = useSensors(
        useSensor(MouseSensor, MOUSE_OPTIONS),
        useSensor(TouchSensor, TOUCH_OPTIONS),
        useSensor(KeyboardSensor, keyboardOptions)
    )

    const screenReaderInstructions = useMemo(
        () => ({ draggable: getScreenReaderInstructions() }),
        []
    )

    const endDrag = () => {
        setActiveId(null)
        setFrozenDirty(null)
        setKeyboardDrag(false)
    }

    const handleDragStart = ({ active, activatorEvent }) => {
        const current = stateRef.current
        startSnapshotRef.current = {
            order: current.order,
            topCount: current.topCount,
        }
        freshCrossRef.current = false
        forcedOverRef.current = null
        keyboardRef.current = activatorEvent?.type === 'keydown'
        setKeyboardDrag(keyboardRef.current)
        setFrozenDirty(isDirty(current))
        setActiveId(active.id)
    }

    const handleDragOver = ({ active, over }) => {
        if (
            !shouldCrossGroup(stateRef.current, {
                activeId: active.id,
                overId: over?.id,
                recentlyMoved: recentlyMovedRef.current,
            })
        ) {
            return
        }
        recentlyMovedRef.current = true
        forcedOverRef.current = null
        freshCrossRef.current = true
        // The remount drops focus, which is all a keyboard drag has: restore
        // it (effect below).
        if (keyboardRef.current) {
            pendingFocusRef.current = active.id
        }
        dispatch({ type: 'MOVE_TO_OTHER_GROUP', name: active.id })
    }

    // Groups are crossed live in onDragOver, so a drop only reorders inside a
    // group (MOVE ignores a zone, or an `over` stale in the other group).
    // After a keyboard crossing `over` is stale by definition: dropping means
    // "at the boundary", where the app already is.
    const handleDragEnd = ({ active, over }) => {
        const afterKeyboardCrossing =
            keyboardRef.current && freshCrossRef.current
        endDrag()
        if (over && !afterKeyboardCrossing) {
            dispatch({ type: 'MOVE', active: active.id, over: over.id })
        }
    }

    const handleDragCancel = () => {
        endDrag()
        // Crossings were applied live: undo them too.
        dispatch({ type: 'RESTORE', snapshot: startSnapshotRef.current })
    }

    const moveToOtherGroup = useCallback(
        (name) => {
            if (saving) {
                return
            }
            const current = stateRef.current
            const group = getGroupOf(current, name)
            if (!group || !canCrossGroup(current, group)) {
                return
            }
            pendingFocusRef.current = name
            dispatch({ type: 'MOVE_TO_OTHER_GROUP', name })
        },
        [saving, dispatch, stateRef]
    )

    const { order, topCount } = state

    // Two effects on purpose: the focus restore may return early without
    // touching the ping-pong guard reset.
    useEffect(() => {
        const name = pendingFocusRef.current
        if (name) {
            pendingFocusRef.current = null
            findAppButton(name)?.focus()
        }
    }, [order, topCount])

    useEffect(() => {
        const frame = requestAnimationFrame(() => {
            recentlyMovedRef.current = false
        })
        return () => cancelAnimationFrame(frame)
    }, [order, topCount])

    // Without this the cursor flips between grab, grabbing and the arrow as
    // the layout shifts during a crossing. Keyboard drags have no cursor.
    const pointerDrag = activeId !== null && !keyboardDrag
    useEffect(() => {
        if (!pointerDrag) {
            return undefined
        }
        document.body.classList.add(DRAGGING_BODY_CLASS)
        return () => document.body.classList.remove(DRAGGING_BODY_CLASS)
    }, [pointerDrag])

    // dnd-kit sizes the overlay wrapper once, at drag start. A crossing
    // changes the app's shape (tile <-> row), so re-measure and override.
    const activeGroup = activeId ? getGroupOf(state, activeId) : null
    useLayoutEffect(() => {
        const node = activeId ? findAppButton(activeId) : null
        if (node) {
            const { offsetWidth: width, offsetHeight: height } = node
            setOverlaySize((size) =>
                size?.width === width && size?.height === height
                    ? size
                    : { width, height }
            )
        }
    }, [activeId, activeGroup])

    return {
        dndContextProps: {
            sensors,
            collisionDetection,
            onDragStart: handleDragStart,
            onDragOver: handleDragOver,
            onDragEnd: handleDragEnd,
            onDragCancel: handleDragCancel,
            accessibility: {
                announcements: NO_ANNOUNCEMENTS,
                screenReaderInstructions,
            },
        },
        activeId,
        activeGroup,
        keyboardDrag,
        overlaySize,
        frozenDirty,
        moveToOtherGroup,
    }
}
