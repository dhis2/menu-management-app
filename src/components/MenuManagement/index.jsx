import { CenteredContent, CircularLoader, NoticeBox } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React from 'react'
import { useApps } from '../../api/useApps.js'
import { useTopAppsCount } from '../../api/useTopAppsCount.js'
import i18n from '../../locales/index.js'
import MenuEditorView from './MenuEditorView.jsx'

const getStatusView = ({ loading, error }) => {
    if (loading) {
        return (
            <CenteredContent>
                <CircularLoader />
            </CenteredContent>
        )
    }
    if (error) {
        return (
            <NoticeBox
                error
                title={i18n.t('Something went wrong whilst loading your apps')}
            >
                {error.message}
            </NoticeBox>
        )
    }
    return null
}

/**
 * Waits for what the editor needs, then mounts the view, whose state is
 * initialised from this data once.
 *
 * VERSION-TOGGLE: remove `grouped` when 42 is the lowest supported version.
 * Without Top apps (v41) the size is neither read nor saved.
 *
 * A size that was never saved is fine (the default applies), but one that
 * could not be read is an error: the editor is not shown, since showing the
 * default as the saved size would overwrite the real one on Save.
 */
const MenuManagement = ({ titleRef, grouped }) => {
    const apps = useApps()
    const count = useTopAppsCount({ enabled: grouped })

    return (
        getStatusView({
            loading: apps.loading || count.loading,
            error: apps.error ?? count.error,
        }) ?? (
            <MenuEditorView
                appsByName={apps.appsByName}
                order={apps.order}
                grouped={grouped}
                topCount={count.count}
                titleRef={titleRef}
            />
        )
    )
}

MenuManagement.propTypes = {
    grouped: PropTypes.bool.isRequired,
    titleRef: PropTypes.shape({ current: PropTypes.any }).isRequired,
}

export default MenuManagement
