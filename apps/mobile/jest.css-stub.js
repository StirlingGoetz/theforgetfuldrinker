// Jest identity stub for CSS (Story 2.4 ATDD in-flight fix, recorded).
// The app route sources import ../global.css by repo convention (Uniwind AD-8
// styling glue — the 1.2 scaffold _layout/index already did); jest-expo's
// transform chain has no CSS handling (the jest lane predates the app/ root,
// TD-1's config edit is the first to pull global.css into the render lane).
// CSS carries no module exports and no test-observable behavior in this lane —
// the identity mapping is the standard jest treatment and changes no arm's
// semantics (all L2 contract assertions are text/testID/navigation-shape).
module.exports = {};
