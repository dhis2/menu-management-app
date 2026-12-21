import { useConfig } from '@dhis2/app-runtime'

// VERSION-TOGGLE: remove when 42 is the lowest supported version
/**
 * Whether the server has Top apps (from v42, the command palette shows the
 * first apps of the user's order in a grid). Unknown version: no.
 */
export const useTopAppsSupported = () => {
    const { serverVersion } = useConfig()
    const { major = 0, minor = 0 } = serverVersion ?? {}
    return major > 2 || (major === 2 && minor >= 42)
}
