// PLANTED VIOLATION (fixture): deep subpath import bypassing the public entry point.
import { palettes } from "@forgetfuldrinker/domain/src/internal/thing";

export const leak = palettes;
