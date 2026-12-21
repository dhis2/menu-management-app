import { Button, ButtonStrip } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React from 'react'
import i18n from '../../locales/index.js'
import classes from './EditorToolbar.module.css'

/**
 * Save/Discard toolbar; its presence is the dirty indicator. It stays mounted
 * and animates its height; closed, it is visibility:hidden, which also takes
 * its buttons out of the tab order. Not a live region: unsaved changes are the
 * normal working state, not an event to announce.
 */
const EditorToolbar = ({ isDirty, saving, onSave, onDiscard }) => (
    <div
        className={classes.slot}
        data-test="menu-editor-toolbar"
        data-open={isDirty}
    >
        <div className={classes.inner}>
            <div className={classes.toolbar}>
                <span className={classes.status}>
                    {i18n.t('You have unsaved changes')}
                </span>
                <ButtonStrip end>
                    <Button
                        secondary
                        disabled={saving}
                        onClick={onDiscard}
                        dataTest="menu-editor-discard"
                    >
                        {i18n.t('Discard changes')}
                    </Button>
                    <Button
                        primary
                        disabled={saving}
                        loading={saving}
                        onClick={onSave}
                        dataTest="menu-editor-save"
                    >
                        {saving ? i18n.t('Saving…') : i18n.t('Save')}
                    </Button>
                </ButtonStrip>
            </div>
        </div>
    </div>
)

EditorToolbar.propTypes = {
    isDirty: PropTypes.bool.isRequired,
    saving: PropTypes.bool.isRequired,
    onDiscard: PropTypes.func.isRequired,
    onSave: PropTypes.func.isRequired,
}

export default EditorToolbar
