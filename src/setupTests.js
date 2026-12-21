import '@testing-library/jest-dom'

// jsdom has no matchMedia.
window.matchMedia = (query) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
})
