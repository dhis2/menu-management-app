import { DEFAULT_TOP_APPS_COUNT, MAX_TOP_APPS_COUNT } from '../constants.js'
import { parseTopAppsCount } from './useTopAppsCount.js'

describe('parseTopAppsCount', () => {
    it.each([
        [12, 12],
        ['12', 12],
        [1, 1],
        [MAX_TOP_APPS_COUNT, MAX_TOP_APPS_COUNT],
        [MAX_TOP_APPS_COUNT + 1, MAX_TOP_APPS_COUNT],
    ])('accepts %p and returns %p', (value, expected) => {
        expect(parseTopAppsCount(value)).toBe(expected)
    })

    it.each([0, -1, 2.5, 'abc', undefined, null, NaN, [], {}, ''])(
        'falls back to the default for an invalid value: %p',
        (value) => {
            expect(parseTopAppsCount(value)).toBe(DEFAULT_TOP_APPS_COUNT)
        }
    )
})
