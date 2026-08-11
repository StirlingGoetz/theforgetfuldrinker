// CLEAN (fixture): imports via the public entry point + intra-package relative import.
import { colors } from "@forgetfuldrinker/design-tokens";
import { helper } from "./helper";

export const screenBackground = colors.bg ?? helper;
