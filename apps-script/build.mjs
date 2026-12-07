/* Builds one pasteable Apps Script file. Pure ASCII. */
import { readFileSync, writeFileSync } from "node:fs";

const logic = readFileSync(new URL("./logic.js", import.meta.url), "utf8")
  .replace(/\r\n/g, "\n")
  .replace(/if \(typeof module[\s\S]*$/, "");
const request = readFileSync(new URL("./request.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const art = readFileSync(new URL("./art.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const { writeFrame } = await import("./frame-build.mjs");
writeFrame();
const frame = readFileSync(new URL("./frame.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const config = readFileSync(new URL("../js/config.js", import.meta.url), "utf8");
const copies = Number((config.match(/var MEAT_SHEET_COPIES = (\d+)/) || [])[1]);
const rule = (config.match(/var MEAT_RULE_TEXT = "([^"]*)";/) || [])[1];
if (!(copies >= 1) || !rule) {
  console.error("MEAT_SHEET_COPIES or MEAT_RULE_TEXT is missing from js/config.js");
  process.exit(1);
}
const gas = "var MEAT_SHEET_COPIES = " + copies + ";\nvar MEAT_RULE_TEXT = " + JSON.stringify(rule) + ";\n" + readFileSync(new URL("./gas.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const text = logic + "\n" + request + "\n" + art + "\n" + frame + "\n" + gas;
if (/[^\n\r\t\x20-\x7E]/.test(text)) {
  console.error("Code.gs must be plain ASCII");
  process.exit(1);
}
writeFileSync(new URL("./Code.gs", import.meta.url), text);
console.log("Wrote apps-script/Code.gs", text.length);

const { createRequire } = await import("node:module");
const require = createRequire(import.meta.url);
const PantryDash = require("./logic.js");
const columns = "/* Paste into the live Code.gs file, replacing the old sign-up column list.\n   Do not paste this into Dashboard.gs. Dashboard.gs already writes these columns.\n   Identification, then Income, then Demographics. */\nvar SIGNUP_COLUMN_ORDER = " + JSON.stringify(PantryDash.signupColumns()) + ";\n";
if (/[^\n\r\t\x20-\x7E]/.test(columns)) {
  console.error("signup-columns.gs must be plain ASCII");
  process.exit(1);
}
writeFileSync(new URL("./signup-columns.gs", import.meta.url), columns);
console.log("Wrote apps-script/signup-columns.gs", columns.length);
