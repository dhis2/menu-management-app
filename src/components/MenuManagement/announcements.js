import i18n from '../../locales/index.js'
import { GROUP_TOP } from './menuReducer.js'

// VERSION-TOGGLE: drop `grouped` when 42 is the lowest supported version
/** The name a group is shown and read out under ("Your apps" in v41). */
export const getGroupLabel = (group, grouped) => {
    if (!grouped) {
        return i18n.t('Your apps')
    }
    return group === GROUP_TOP ? i18n.t('Top apps') : i18n.t('All other apps')
}

export const getScreenReaderInstructions = () =>
    i18n.t(
        'Press Space or Enter to pick up an app. Use the arrow keys to move it. Press Space or Enter to drop it, or Escape to cancel.'
    )

export const getAppLabel = (app) => app.displayName || app.name
