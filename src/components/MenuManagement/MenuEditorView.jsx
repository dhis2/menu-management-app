import { useAlert } from '@dhis2/app-runtime'
import { DndContext, DragOverlay } from '@dnd-kit/core'
import PropTypes from 'prop-types'
import React, { useEffect, useMemo, useReducer, useState } from 'react'
import { useSaveMenuOrder } from '../../api/useSaveMenuOrder.js'
import { useSaveTopAppsCount } from '../../api/useSaveTopAppsCount.js'
import i18n from '../../locales/index.js'
import { getGroupLabel } from './announcements.js'
import EditorSection from './EditorSection.jsx'
import EditorToolbar from './EditorToolbar.jsx'
import {
    GROUP_OTHER,
    GROUP_TOP,
    getGroups,
    hasOrderChanged,
    hasTopCountChanged,
    init,
    isDirty as selectIsDirty,
    reducer,
} from './menuReducer.js'
import SortableAppItem, { AppFace } from './SortableAppItem.jsx'
import itemClasses from './SortableAppItem.module.css'
import { useEditorDnd } from './useEditorDnd.js'
import { usePrefersReducedMotion } from './usePrefersReducedMotion.js'

const MenuEditorView = ({
    appsByName,
    order,
    grouped: initialGrouped,
    topCount,
    titleRef,
}) => {
    const [state, dispatch] = useReducer(
        reducer,
        { order, topCount, grouped: initialGrouped },
        init
    )
    const { grouped } = state
    const [saving, setSaving] = useState(false)
    const reducedMotion = usePrefersReducedMotion()
    const saveMenuOrder = useSaveMenuOrder()
    const saveTopAppsCount = useSaveTopAppsCount()

    const { show: showSuccessAlert } = useAlert(i18n.t('Apps menu saved'), {
        success: true,
    })
    const { show: showErrorAlert } = useAlert((message) => message, {
        critical: true,
    })

    const dnd = useEditorDnd({
        state,
        dispatch,
        saving,
        reducedMotion,
    })
    const { activeId, activeGroup, frozenDirty } = dnd

    const dirty = selectIsDirty(state)
    const { order: currentOrder, topCount: currentTopCount } = state
    const groups = useMemo(
        () => getGroups({ order: currentOrder, topCount: currentTopCount }),
        [currentOrder, currentTopCount]
    )

    useEffect(() => {
        if (!dirty) {
            return undefined
        }
        const handler = (event) => {
            event.preventDefault()
            event.returnValue = ''
        }
        window.addEventListener('beforeunload', handler)
        return () => window.removeEventListener('beforeunload', handler)
    }, [dirty])

    // The toolbar closes once there is nothing to save, dropping focus from
    // its button. preventScroll: the title is at the top of the page.
    const focusTitle = () => titleRef.current?.focus({ preventScroll: true })

    // The toolbar is still visible while it closes and during a keyboard
    // drag (groups are crossed live): not a time to save or discard.
    const handleDiscard = () => {
        if (!dirty || activeId) {
            return
        }
        dispatch({ type: 'RESTORE', snapshot: state.baseline })
        focusTitle()
    }

    // The order and the size are two requests, each sent only if changed.
    // Each is committed on its own, so after a partial failure a second Save
    // sends only what is left.
    const handleSave = async () => {
        if (!dirty || activeId) {
            return
        }
        setSaving(true)
        try {
            if (hasOrderChanged(state)) {
                await saveMenuOrder(state.order)
                dispatch({ type: 'COMMIT', payload: { order: state.order } })
            }
            if (hasTopCountChanged(state)) {
                await saveTopAppsCount(state.topCount)
                dispatch({
                    type: 'COMMIT',
                    payload: { topCount: state.topCount },
                })
            }
            showSuccessAlert()
            focusTitle()
        } catch (error) {
            showErrorAlert(
                i18n.t('Failed to save apps menu. {{- message}}', {
                    message: error.message,
                })
            )
        } finally {
            setSaving(false)
        }
    }

    const renderItems = (names, group) =>
        names.map((name) => (
            <SortableAppItem
                key={name}
                app={appsByName[name]}
                group={group}
                disabled={saving}
                reducedMotion={reducedMotion}
                onMoveToOtherGroup={dnd.moveToOtherGroup}
            />
        ))

    const activeApp = activeId ? appsByName[activeId] : null

    // VERSION-TOGGLE: remove when 42 is the lowest supported version.
    // v41: a single "Your apps" grid holding every app.
    const sections = [{ group: GROUP_TOP, items: groups.top }]
    if (grouped) {
        sections.push({ group: GROUP_OTHER, items: groups.other })
    }

    return (
        <DndContext {...dnd.dndContextProps}>
            <EditorToolbar
                isDirty={frozenDirty ?? dirty}
                saving={saving}
                onSave={handleSave}
                onDiscard={handleDiscard}
            />

            {sections.map(({ group, items }) => (
                <EditorSection
                    key={group}
                    title={getGroupLabel(group, grouped)}
                    group={group}
                    items={items}
                >
                    {renderItems(items, group)}
                </EditorSection>
            ))}

            <DragOverlay
                style={dnd.overlaySize || undefined}
                dropAnimation={reducedMotion ? null : undefined}
                transition={reducedMotion ? null : undefined}
            >
                {activeApp && (
                    <div
                        className={[
                            itemClasses.overlay,
                            activeGroup === GROUP_OTHER
                                ? itemClasses.row
                                : itemClasses.tile,
                            dnd.keyboardDrag && itemClasses.keyboard,
                        ]
                            .filter(Boolean)
                            .join(' ')}
                    >
                        <AppFace app={activeApp} />
                    </div>
                )}
            </DragOverlay>
        </DndContext>
    )
}

MenuEditorView.propTypes = {
    appsByName: PropTypes.object.isRequired,
    grouped: PropTypes.bool.isRequired,
    order: PropTypes.arrayOf(PropTypes.string).isRequired,
    titleRef: PropTypes.shape({ current: PropTypes.any }).isRequired,
    topCount: PropTypes.number.isRequired,
}

export default MenuEditorView
