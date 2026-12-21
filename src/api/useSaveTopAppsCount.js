import { useDataEngine } from '@dhis2/app-runtime'
import { useCallback } from 'react'
import { TOP_APPS_COUNT_RESOURCE } from '../constants.js'

// PUT creates the key when it is missing and replaces it otherwise
const mutation = {
    resource: TOP_APPS_COUNT_RESOURCE,
    type: 'replace',
    data: ({ count }) => count,
}

export const useSaveTopAppsCount = () => {
    const engine = useDataEngine()

    return useCallback(
        (count) => engine.mutate(mutation, { variables: { count } }),
        [engine]
    )
}
