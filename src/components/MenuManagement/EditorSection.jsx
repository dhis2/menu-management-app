import { useDroppable } from '@dnd-kit/core'
import {
    SortableContext,
    rectSortingStrategy,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import PropTypes from 'prop-types'
import React, { useId } from 'react'
import { ZONE_BY_GROUP } from './dndUtils.js'
import classes from './MenuManagement.module.css'
import { GROUP_OTHER, GROUP_TOP } from './menuReducer.js'

const SECTIONS = {
    [GROUP_TOP]: {
        strategy: rectSortingStrategy,
        className: classes.grid,
    },
    [GROUP_OTHER]: {
        strategy: verticalListSortingStrategy,
        className: classes.list,
    },
}

/**
 * One titled group of apps. The list is a droppable zone, so an app can land
 * in the group's empty space.
 */
const EditorSection = ({ title, group, items, children }) => {
    const { strategy, className } = SECTIONS[group]
    const headingId = useId()
    const { setNodeRef } = useDroppable({ id: ZONE_BY_GROUP[group] })

    return (
        <section className={classes.section}>
            <h2 id={headingId} className={classes.heading}>
                {title}
            </h2>
            <SortableContext items={items} strategy={strategy}>
                <ol
                    ref={setNodeRef}
                    role="list"
                    aria-labelledby={headingId}
                    className={className}
                >
                    {children}
                </ol>
            </SortableContext>
        </section>
    )
}

EditorSection.propTypes = {
    group: PropTypes.oneOf([GROUP_TOP, GROUP_OTHER]).isRequired,
    items: PropTypes.arrayOf(PropTypes.string).isRequired,
    title: PropTypes.string.isRequired,
    children: PropTypes.node,
}

export default EditorSection
