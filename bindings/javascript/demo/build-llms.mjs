/** Write llms.txt for the npm package and the documentation site: npm run llms */
import { writeFileSync } from "node:fs";

import { guide } from "./playground-code.js";

for (const path of ["../llms.txt", "../../../docs/llms.txt"]) writeFileSync(new URL(path, import.meta.url), guide());
