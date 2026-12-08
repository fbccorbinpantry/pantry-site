/* One-time sheet import. Reads js/more-help-data.js and writes a CSV. */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const PantryDash = require("./logic.js");
const source = readFileSync(new URL("../js/more-help-data.js", import.meta.url), "utf8");
const window = {};
// The data file assigns window.MORE_HELP. It is not a module.
eval(source);

const header = ["id", "topic", "topic_title", "name", "text", "counties", "links", "phones", "lines", "texts"];

function cell(value) {
  const text = String(value == null ? "" : value);
  if (/[",\n]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
  return text;
}

const lines = [header.join(",")];
let n = 1;
window.MORE_HELP.sections.forEach((section) => {
  section.entries.forEach((entry) => {
    const id = "help-" + String(n).padStart(3, "0");
    n += 1;
    const row = PantryDash.entryToRow(Object.assign({}, entry, {
      id: id,
      topic: section.id,
      topicTitle: section.title
    }));
    lines.push(row.map(cell).join(","));
  });
});

writeFileSync(new URL("../data/more-help-links.csv", import.meta.url), lines.join("\n") + "\n");
console.log("rows", n - 1);
