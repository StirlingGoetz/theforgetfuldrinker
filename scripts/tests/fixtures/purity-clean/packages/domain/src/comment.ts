// CLEAN (fixture): a doc comment mentioning a forbidden import must NOT trip the gate.
// Note: never import { z } from "zod" in this package.

export const note = "docs may discuss forbidden imports without importing them";
