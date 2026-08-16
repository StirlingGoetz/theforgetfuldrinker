// SANCTUARY: the strings module is the source of truth for user-facing copy —
// its raw values must NEVER be scanned by the gate (design §B). These literals
// deliberately look exactly like what the gate forbids in app code; if the
// sanctuary discipline breaks, this clean fixture goes red.
export const strings = {
	homeTitle: "The Forgetful Drinker — placeholder",
	backAction: "Back",
	backLabel: "Back",
	logTitle: "What I tasted",
	logPlaceholder: "What did you pour?",
	logHint: "Adds a new entry to your record",
	readError: "Couldn't load your record.",
	readErrorAction: "Try again",
} as const;
