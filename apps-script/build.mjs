/* Builds one pasteable Apps Script file. Pure ASCII. */
import { readFileSync, writeFileSync } from "node:fs";

const logic = readFileSync(new URL("./logic.js", import.meta.url), "utf8")
  .replace(/\r\n/g, "\n")
  .replace(/if \(typeof module[\s\S]*$/, "");
const request = readFileSync(new URL("./request.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const art = readFileSync(new URL("./art.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const gas = readFileSync(new URL("./gas.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const text = logic + "\n" + request + "\n" + art + "\n" + gas;
if (/[^\n\r\t\x20-\x7E]/.test(text)) {
  console.error("Code.gs must be plain ASCII");
  process.exit(1);
}
writeFileSync(new URL("./Code.gs", import.meta.url), text);
console.log("Wrote apps-script/Code.gs", text.length);
