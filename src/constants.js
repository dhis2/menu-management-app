// These mirror the global shell's command-palette/utils/constants.js, which
// reads the same setting. Keep them in sync.
export const DEFAULT_TOP_APPS_COUNT = 8

// A larger saved size is read as this.
export const MAX_TOP_APPS_COUNT = 24

const USER_DATASTORE_NAMESPACE = 'global-shell'
const USER_DATASTORE_TOP_APPS_KEY = 'topAppsCount'

export const TOP_APPS_COUNT_RESOURCE = `userDataStore/${USER_DATASTORE_NAMESPACE}/${USER_DATASTORE_TOP_APPS_KEY}`
