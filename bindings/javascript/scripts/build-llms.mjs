/** Write llms.txt and the table of options for the npm package and the documentation site: npm run llms */
import { writeFileSync } from "node:fs";

import { guide, optionTables } from "../../../docs/assets/playground-code.js";

for (const path of ["../llms.txt", "../../../docs/llms.txt"]) writeFileSync(new URL(path, import.meta.url), guide());
writeFileSync(new URL("../../../docs/includes/options.md", import.meta.url), optionTables());
