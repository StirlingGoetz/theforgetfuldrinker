/** The locked verdict vocabulary shared by storage and all future consumers. */
export const VERDICTS = ["Disliked", "Fine", "Liked", "Loved"] as const;

export type Verdict = (typeof VERDICTS)[number];
