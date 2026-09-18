// Clean: intra-package relative import + node: builtin only (zero deps declared).
import { sep } from "node:path";

import { hue } from "./tokens.ts";

export const marker = `${hue}${sep}`;
