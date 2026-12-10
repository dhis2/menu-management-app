import { IconDragHandle16 } from '@dhis2/ui'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import PropTypes from 'prop-types'
import React, { memo } from 'react'
import i18n from '../../locales/index.js'
import { getAppLabel } from './announcements.js'
import { GROUP_OTHER, GROUP_TOP } from './menuReducer.js'
import classes from './SortableAppItem.module.css'

const appShape = PropTypes.shape({
    name: PropTypes.string.isRequired,
    displayName: PropTypes.string,
    icon: PropTypes.string,
})

/**
 * Grip, icon and name of an app, shared with the DragOverlay copy. The grip is
 * purely visual: the listeners are on the whole button. `title` shows the full
 * name where the label is cut short (a row).
 */
export const AppFace = ({ app, title }) => (
    <>
        <span className={classes.handle} aria-hidden="true">
            <IconDragHandle16 />
        </span>
        <img className={classes.icon} src={app.icon} alt="" />
        <span className={classes.label} title={title}>
            {getAppLabel(app)}
        </span>
    </>
)

AppFace.propTypes = {
    app: appShape.isRequired,
    title: PropTypes.string,
}

/**
 * One app. Crossing between the groups remounts it into the other <ol>, which
 * is also what swaps its shape between tile and row. Double-click moves it to
 * the other group; keyboard users do the same with Space and the arrow keys.
 */
const SortableAppItem = ({
    app,
    group,
    disabled,
    reducedMotion,
    onMoveToOtherGroup,
}) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: app.name,
        disabled,
        transition: reducedMotion ? null : undefined,
    })

    const isRow = group === GROUP_OTHER

    return (
        <li
            ref={setNodeRef}
            style={{
                transform: CSS.Translate.toString(transform),
                transition,
            }}
            className={isDragging ? classes.isDragging : undefined}
        >
            <button
                type="button"
                className={isRow ? classes.row : classes.tile}
                {...attributes}
                {...listeners}
                data-app-name={app.name}
                onDoubleClick={() => onMoveToOtherGroup(app.name)}
                aria-roledescription={i18n.t('sortable app')}
            >
                <AppFace
                    app={app}
                    title={isRow ? getAppLabel(app) : undefined}
                />
            </button>
        </li>
    )
}

SortableAppItem.propTypes = {
    app: appShape.isRequired,
    disabled: PropTypes.bool.isRequired,
    group: PropTypes.oneOf([GROUP_TOP, GROUP_OTHER]).isRequired,
    reducedMotion: PropTypes.bool.isRequired,
    onMoveToOtherGroup: PropTypes.func.isRequired,
}

export default memo(SortableAppItem)
