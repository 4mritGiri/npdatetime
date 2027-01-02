/** Write llms.txt, the types and the table of options for the npm package and the documentation site: npm run llms */

import { writeFileSync } from "node:fs";

import { docParts, guide, optionTables, types } from "../../../docs/assets/playground-code.js";

for (const path of ["../llms.txt", "../../../docs/llms.txt"]) writeFileSync(new URL(path, import.meta.url), guide());
writeFileSync(new URL("../../../docs/includes/options.md", import.meta.url), optionTables());
writeFileSync(new URL("../picker.d.ts", import.meta.url), types());
for (const [name, text] of Object.entries(docParts())) writeFileSync(new URL(`../../../docs/includes/${name}`, import.meta.url), text);
