// CLEAN (fixture): imports quoted inside comments and string literals must NOT be
// treated as real imports (regression: lexical awareness).
// Never do this: import { x } from "@forgetfuldrinker/domain/src/internal/commented";
const doc = 'for example: import { a } from "@forgetfuldrinker/validation/src/x"';
/* Previously: require("@forgetfuldrinker/domain/src/internal/nope"); */

export const note = doc;
