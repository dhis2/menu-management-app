import { useDataQuery } from '@dhis2/app-runtime'
import {
    DEFAULT_TOP_APPS_COUNT,
    MAX_TOP_APPS_COUNT,
    TOP_APPS_COUNT_RESOURCE,
} from '../constants.js'

// Copy of parseTopAppsCount in the global shell, which reads the same key
// (userDataStore global-shell/topAppsCount). Change both together, or the
// editor and the palette will disagree on Top apps.
export const parseTopAppsCount = (value) => {
    const count = Number(value)
    return Number.isInteger(count) && count >= 1
        ? Math.min(count, MAX_TOP_APPS_COUNT)
        : DEFAULT_TOP_APPS_COUNT
}

const query = {
    count: {
        resource: TOP_APPS_COUNT_RESOURCE,
    },
}

// The key does not exist until the first save. Without a JSON error body (a
// proxy answering) app-runtime keeps only the status, in the message.
const isNotFound = (error) =>
    error?.details?.httpStatusCode === 404 ||
    error?.details?.status === 404 ||
    (error?.message ?? '').endsWith('(404)')

/**
 * Reads the user's saved size of Top apps. A missing key (404) means "not set"
 * and the default applies. Any other failure is returned as `error`: unlike
 * the shell, the editor writes the value, and showing the default as the saved
 * size would overwrite the real one on Save. Nothing is requested with
 * `enabled` false (v41).
 */
export const useTopAppsCount = ({ enabled = true } = {}) => {
    const { loading, error, data } = useDataQuery(query, { lazy: !enabled })
    return {
        loading,
        error: isNotFound(error) ? undefined : error,
        count: parseTopAppsCount(data?.count),
    }
}
