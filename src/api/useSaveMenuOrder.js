import { useDataEngine } from '@dhis2/app-runtime'
import { useCallback } from 'react'

const mutation = {
    resource: 'menu',
    type: 'create',
    data: ({ items }) => items,
}

/** POST /api/menu: replaces the user's whole ordered list of app names. */
export const useSaveMenuOrder = () => {
    const engine = useDataEngine()

    return useCallback(
        (items) => engine.mutate(mutation, { variables: { items } }),
        [engine]
    )
}
