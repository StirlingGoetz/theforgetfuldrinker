// CLEAN (fixture): declared dependency imports allowed per the 2026-08-15 ratified
// narrowing — "zod" IS declared in this package's own package.json dependencies,
// exact match and subpath forms both legal.
import { z } from "zod";
import { z as z4 } from "zod/v4";

export const schema = z.string();
export const schema4 = z4.string().meta({ note: "declared-dep subpath import" });
export { z };
