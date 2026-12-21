import { useDataQuery, useConfig } from '@dhis2/app-runtime'
import { useMemo } from 'react'

const query = {
    apps: {
        resource: 'action::menu/getModules',
    },
}

// A loop, not a regex: /\/+$/ backtracks on long runs of slashes.
const trimSlashes = (part) => {
    let start = 0
    let end = part.length
    while (start < end && part[start] === '/') {
        start++
    }
    while (end > start && part[end - 1] === '/') {
        end--
    }
    return part.slice(start, end)
}

const joinPath = (...parts) => {
    const realParts = parts.filter((part) => !!part)
    return realParts.map(trimSlashes).join('/')
}

/**
 * Fetches the current user's apps, already in their saved menu order, and
 * resolves each app's icon to an absolute URL.
 */
export const useApps = () => {
    const { baseUrl } = useConfig()
    const { loading, error, data } = useDataQuery(query)

    return useMemo(() => {
        if (!data) {
            return { loading, error }
        }

        const getPath = (path) =>
            path && (path.startsWith('http:') || path.startsWith('https:'))
                ? path
                : joinPath(baseUrl, 'api', path)

        const apps = data.apps.modules.map((app) => ({
            ...app,
            icon: getPath(app.icon),
        }))

        return {
            loading,
            error,
            appsByName: Object.fromEntries(apps.map((app) => [app.name, app])),
            order: apps.map(({ name }) => name),
        }
    }, [data, loading, error, baseUrl])
}
