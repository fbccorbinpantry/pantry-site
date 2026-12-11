/* Loads the built Code.gs the way Apps Script would: one script, last function wins. */
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import vm from "node:vm";

const src = readFileSync(new URL("../apps-script/Code.gs", import.meta.url), "utf8");
let failed = 0;

function check(condition, message) {
  if (condition) {
    console.log("ok:", message);
    return;
  }
  console.error("FAIL:", message);
  failed += 1;
}

function topLevelFunctions(text) {
  const names = [];
  text.split("\n").forEach((line) => {
    const match = /^function\s+([A-Za-z0-9_]+)/.exec(line);
    if (match) names.push(match[1]);
  });
  return names;
}

const names = topLevelFunctions(src);
const seen = {};
names.forEach((name) => { seen[name] = (seen[name] || 0) + 1; });
const duplicates = Object.keys(seen).filter((name) => seen[name] > 1);
check(duplicates.length === 0, duplicates.length ? "duplicate functions: " + duplicates.join(", ") : "the built script has one copy of each function");
check(seen.pantryMoveLink === 1 && seen.pantryShiftLink === 1, "delete uses the request handler, not a second sheet function");

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function decodePng(b64) {
  const buf = Buffer.from(b64, "base64");
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!buf.subarray(0, 8).equals(sig)) throw new Error("signature");
  let offset = 8;
  let idat = [];
  let ended = false;
  while (offset + 12 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + length);
    if (data.length !== length) throw new Error("short " + type);
    const crc = buf.readUInt32BE(offset + 8 + length);
    if (crc32(Buffer.concat([type, data])) !== crc) throw new Error("crc " + type);
    if (type.toString() === "IDAT") idat.push(data);
    if (type.toString() === "IEND") {
      ended = true;
      offset += 12 + length;
      break;
    }
    offset += 12 + length;
  }
  if (!ended || offset !== buf.length) throw new Error("trailing");
  inflateSync(Buffer.concat(idat));
}

function pngGray(b64) {
  const buf = Buffer.from(b64, "base64");
  let offset = 8;
  let width = 0;
  let height = 0;
  const idat = [];
  while (offset + 12 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString();
    const data = buf.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
    }
    if (type === "IDAT") idat.push(data);
    if (type === "IEND") break;
    offset += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(idat));
  let colored = 0;
  let dark = 0;
  let mid = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * (width * 4 + 1) + 1 + x * 4;
      if (!raw[i + 3]) continue;
      if (raw[i] !== raw[i + 1] || raw[i + 1] !== raw[i + 2]) colored += 1;
      if (raw[i + 3] > 200 && raw[i] < 80) dark += 1;
      if (raw[i + 3] > 200 && raw[i] >= 120 && raw[i] <= 200) mid += 1;
    }
  }
  return { colored, dark, mid };
}

const frameStart = src.indexOf("var PANTRY_FRAME = ");
const frameEnd = src.indexOf(";\n", frameStart);
const frame = JSON.parse(src.slice(frameStart + "var PANTRY_FRAME = ".length, frameEnd));
let frameColor = 0;
let frameDark = 0;
let frameMid = 0;
Object.keys(frame).forEach((season) => {
  ["corner", "edgeH", "edgeV"].forEach((part) => {
    const pixels = pngGray(frame[season][part]);
    frameColor += pixels.colored;
    frameDark += pixels.dark;
    frameMid += pixels.mid;
  });
});
check(frameColor === 0 && frameDark === 0 && frameMid > 100, "Doc frame art is grayscale and stays lighter than the text");

const art = JSON.parse(src.match(/var PANTRY_ART = (\{.*?\});/)[1]);
["easter", "halloween", "thanksgiving", "winter", "spring", "summer"].forEach((name) => {
  decodePng(art[name]);
  check(true, name + " art decodes");
});

function sheet(rows) {
  const tab = {
    rows,
    getLastRow() { return this.rows.length; },
    getLastColumn() { return this.rows.reduce((max, row) => Math.max(max, row.length), 1); },
    getDataRange() { return { getValues: () => this.rows.map((row) => row.slice()) }; },
    appendRow(row) { this.rows.push(row.slice()); },
    deleteRow(index) { this.rows.splice(index - 1, 1); },
    clear() { this.rows = []; },
    getRange(row, col, numRows, numCols) {
      const values = [];
      const height = numRows || 1;
      const width = numCols || 1;
      for (let r = 0; r < height; r++) {
        const src = this.rows[row - 1 + r] || [];
        const line = [];
        for (let c = 0; c < width; c++) line.push(src[col - 1 + c] === undefined ? "" : src[col - 1 + c]);
        values.push(line);
      }
      return {
        getValues: () => values,
        setNumberFormat: (format) => { this.numberFormats[row + "," + col] = format; },
        setValue: (value) => {
          while (this.rows.length < row) this.rows.push([]);
          this.rows[row - 1][col - 1] = value;
        },
        setValues: (vals) => { vals.forEach((value, i) => { this.rows[row - 1 + i] = value.slice(); }); }
      };
    }
  };
  Object.defineProperty(tab, "numberFormats", { value: {} });
  return tab;
}

const settings = {
  Settings: sheet([
    ["key", "value"],
    ["volunteer_code", "apple river chair"],
    ["meats_email_enabled", "no"],
    ["signup_sheet_url", "https://docs.google.com/spreadsheets/d/signups/edit"]
  ]),
  "Sign-up log": sheet([["time"]])
};
const help = {
  Links: sheet([["id", "topic", "topic_title", "name", "text", "counties", "links", "phones", "lines", "texts"], ["help-001", "health", "Health", "Example Clinic", "Example help.", "whitley", "", "", "", ""]]),
  Removed: sheet([["id", "topic", "topic_title", "name", "text", "counties", "links", "phones", "lines", "texts"]]),
  "Change log": sheet([["time", "action", "name"]])
};
const meats = {
  "Saved meats": sheet([["name"], ["Oxtail"]]),
  Today: sheet([["name", "out"]]),
  History: sheet([["date", "name", "out"]])
};
const books = { settings: settings, help: help, meats: meats };

function bookApi(tabs) {
  return {
    getSheetByName(name) { return tabs[name] || null; },
    insertSheet(name) { tabs[name] = sheet([]); return tabs[name]; }
  };
}

const folders = {
  pending: { id: "pending", fileIds: ["soup"] },
  recipes: { id: "recipes", fileIds: [] },
  prints: { id: "prints", fileIds: [] }
};
const files = {
  soup: { id: "soup", name: "Example Bean Soup.md", content: "# Example Bean Soup\n\n## Ingredients\n- 1 can example beans\n\n## Steps\n1. Heat.\n<script>alert(1)</script>", folder: "pending" },
  doc1: { id: "doc1", name: "Today's Meats", content: "", folder: "prints" }
};

function driveFolder(id) {
  return {
    getId: () => id,
    getFoldersByName(name) {
      const kids = Object.keys(folders).filter((key) => folders[key].parent === id && folders[key].name === name);
      let index = 0;
      return { hasNext: () => index < kids.length, next: () => driveFolder(kids[index++]) };
    },
    createFolder(name) {
      const nid = "rejected";
      folders[nid] = { id: nid, name, parent: id, fileIds: [] };
      return driveFolder(nid);
    },
    getFiles() {
      let index = 0;
      const ids = folders[id].fileIds;
      return { hasNext: () => index < ids.length, next: () => driveFile(ids[index++]) };
    },
    createFile(name, content) {
      const fid = "made-" + Object.keys(files).length;
      files[fid] = { id: fid, name, content, folder: id };
      folders[id].fileIds.push(fid);
      return driveFile(fid);
    }
  };
}

function driveFile(id) {
  const file = files[id];
  return {
    getId: () => id,
    getName: () => file.name,
    setName(name) { file.name = name; },
    getBlob: () => ({ getDataAsString: () => file.content }),
    setContent(content) { file.content = content; },
    getUrl: () => "https://docs.google.com/document/d/example-test",
    moveTo(dest) {
      folders[file.folder].fileIds = folders[file.folder].fileIds.filter((item) => item !== id);
      file.folder = dest.getId();
      folders[file.folder].fileIds.push(id);
    }
  };
}

const images = [];
const cacheStore = {};
const sandbox = {
  CacheService: { getScriptCache: () => ({
    get: (key) => cacheStore[key],
    put: (key, value) => { cacheStore[key] = String(value); },
    remove: (key) => { delete cacheStore[key]; }
  }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (key) => ({
    SETTINGS_SHEET_ID: "settings",
    HELP_SHEET_ID: "help",
    MEATS_SHEET_ID: "meats",
    MEATS_FOLDER_ID: "prints",
    PENDING_FOLDER_ID: "pending",
    RECIPES_FOLDER_ID: "recipes"
  })[key] || "" }) },
  SpreadsheetApp: { openById: (id) => bookApi(books[id]) },
  DriveApp: { getFolderById: driveFolder, getFileById: (id) => files[id] ? driveFile(id) : null },
  docCreates: 0,
  docBorders: [],
  pageBreaks: 0,
  fontSizes: [],
  docLines: [],
  fontColors: [],
  imageWidths: [],
  DocumentApp: {
    ParagraphHeading: { HEADING1: "h1" },
    HorizontalAlignment: { RIGHT: "right" },
    _doc: null,
    create(name) {
      sandbox.docCreates += 1;
      if (files.doc1 && name) files.doc1.name = name;
      function cornerTable() {
        return {
          setBorderWidth(width) { if (width) sandbox.docBorders.push(width); },
          setBorderColor() {},
          getCell: () => ({
            getChild: () => null,
            appendParagraph(text) {
              sandbox.docLines.push(String(text));
              return {
                setHeading() {},
                setText(value) { sandbox.docLines.push(String(value)); },
                setFontSize(size) { sandbox.fontSizes.push(size); },
                setBold() {},
                setForegroundColor(color) { sandbox.fontColors.push(color); }
              };
            },
            appendImage: (blob) => {
              images.push(blob);
              const image = {
                setWidth(width) { sandbox.imageWidths.push(width); return image; },
                setHeight() { return image; }
              };
              return image;
            }
          })
        };
      }
      function section() {
        return { clear() {}, appendTable: cornerTable };
      }
      const doc = {
        header: null,
        footer: null,
        getId: () => "doc1",
        getUrl: () => "https://docs.google.com/document/d/example-test",
        getBody: () => ({
          clear() {},
          appendParagraph: () => ({ setHeading() {}, setText() {}, setFontSize() {}, setBold() {}, setForegroundColor() {} }),
          appendPageBreak() { sandbox.pageBreaks += 1; },
          appendTable: cornerTable,
          setPageWidth() {},
          setPageHeight() {},
          setMarginTop() {},
          setMarginBottom() {},
          setMarginLeft() {},
          setMarginRight() {}
        }),
        getHeader() { return this.header; },
        addHeader() { this.header = section(); return this.header; },
        getFooter() { return this.footer; },
        addFooter() { this.footer = section(); return this.footer; },
        saveAndClose() {}
      };
      this._doc = doc;
      return doc;
    },
    openById() { return this._doc; }
  },
  Utilities: {
    formatDate: (date, zone, format) => {
      if (format === "yyyy-MM-dd HH:mm") return "2026-12-06 15:00";
      if (format === "MMMM d, yyyy") return "December 6, 2026";
      if (format === "yyyy-MM-dd-HH-mm-u") return "2026-12-03-12-00-4";
      return "2026-12-06";
    },
    base64Decode: (b64) => Array.from(Buffer.from(b64, "base64")),
    newBlob: (bytes) => ({ bytes: bytes })
  },
  ContentService: {
    MimeType: { JSON: "json" },
    createTextOutput: (text) => {
      const out = { getContent: () => text, setMimeType: () => out };
      return out;
    }
  },
  MailApp: { sendEmail() { throw new Error("mail"); } },
  UrlFetchApp: { fetch() { throw new Error("fetch"); } },
  MimeType: { PLAIN_TEXT: "text/plain" }
};

vm.runInNewContext(src, sandbox, { filename: "Code.gs" });

function post(fields) {
  const output = sandbox.pantryHookPost({ parameter: Object.assign({ device_id: "testdevice", volunteer_code: "apple river chair" }, fields) });
  if (!output) return null;
  return JSON.parse(output.getContent());
}

const removed = post({ action: "links_remove", id: "help-001" });
check(removed && removed.ok === true, "delete moves a link");
check(help.Links.rows.length === 1 && help.Removed.rows.length === 2, "the link leaves Links and lands in Removed");
const undone = post({ action: "links_undo", id: "help-001" });
check(undone && undone.ok === true && help.Links.rows.length === 2 && help.Removed.rows.length === 1, "undo puts the link back");

const read = post({ action: "recipes_read", id: "soup" });
check(read && read.ok && read.markdown.indexOf("<script>") !== -1, "the recipe text comes back for a preview");
check(sandbox.PantryDash.escapeHtml(read.markdown).indexOf("<script>") === -1, "recipe text is escaped before it can run");
const approved = post({ action: "recipes_approve", id: "soup" });
check(approved && approved.ok && files.soup.folder === "recipes", "approve publishes the recipe into Pantry Recipes");
files.soup.folder = "pending";
folders.recipes.fileIds = folders.recipes.fileIds.filter((id) => id !== "soup");
folders.pending.fileIds.push("soup");
const rejected = post({ action: "recipes_reject", id: "soup" });
check(rejected && rejected.ok && files.soup.folder === "rejected", "reject moves the recipe into Rejected");
const broughtBack = post({ action: "recipes_undo", id: "soup" });
check(broughtBack && broughtBack.ok && files.soup.folder === "pending", "undo puts a rejected recipe back");
const logged = help["Change log"].rows.map((row) => row[1]);
check(logged.indexOf("approve recipe") !== -1 && logged.indexOf("reject recipe") !== -1 && logged.indexOf("undo recipe") !== -1, "approve and reject are in the change log");

const exampleSignup = {
  form_version: "2",
  first_name: "Example",
  last_name: "Test",
  street: "1 Example St",
  city: "Corbin",
  state: "KY",
  county: "Whitley",
  zip: "40701",
  household_size: "2",
  ethnicity: "Prefer not to answer",
  phone_type: "Cell",
  email: "example@example.com",
  snap: "Need SNAP Application Assistance",
  website: ""
};
const early = sandbox.pantryHookPost({ parameter: exampleSignup });
const spam = sandbox.pantryHookPost({ parameter: Object.assign({}, exampleSignup, { website: "https://spam.example" }) });
const incomplete = sandbox.pantryHookPost({ parameter: { form_version: "2", first_name: "Example", website: "" } });
check(early === null && spam === null && incomplete === null, "a sign-up still goes to the old form code");
check(settings["Sign-up log"].rows.length === 1, "a sign-up is not counted before it is accepted");
check(sandbox.pantryRecordSignup({ form_version: "2", first_name: "Example" }) === false, "a failed sign-up is not counted");
check(sandbox.pantryRecordSignup(Object.assign({}, exampleSignup, { website: "https://spam.example" })) === false, "a spam sign-up is not counted");
const beforeSheets = JSON.stringify(books);
check(sandbox.pantryRecordSignup(exampleSignup) === true, "an accepted sign-up is counted");
const logRows = settings["Sign-up log"].rows;
const added = logRows[logRows.length - 1];
check(logRows.length === 2 && added.length === 1 && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(added[0]), "a valid sign-up writes exactly one timestamp");
check(settings["Sign-up log"].numberFormats["2,1"] === "@", "a new sign-up time is stored as plain text");
const after = JSON.parse(JSON.stringify(books));
after.settings["Sign-up log"].rows = JSON.parse(beforeSheets).settings["Sign-up log"].rows;
check(JSON.stringify(after) === beforeSheets, "no other sheet or tab is written");
const week = post({ action: "week_count" });
check(week && week.count === 1, "this week counts those times");

function easternStamp(date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(date);
  const bit = (type) => parts.find((part) => part.type === type).value;
  return bit("year") + "-" + bit("month") + "-" + bit("day") + " " + bit("hour") + ":" + bit("minute");
}

const savedFormat = sandbox.Utilities.formatDate;
sandbox.Utilities.formatDate = (date, zone, format) => {
  if (format === "yyyy-MM-dd HH:mm" && Object.prototype.toString.call(date) === "[object Date]") return easternStamp(date);
  return savedFormat(date, zone, format);
};
function scriptDate(iso) {
  return vm.runInContext("new Date(" + JSON.stringify(iso) + ")", sandbox);
}
settings["Sign-up log"].rows = [
  ["time"],
  [scriptDate("2026-12-07T03:00:00Z")],
  [scriptDate("2026-12-07T04:30:00Z")],
  ["2026-12-01 09:00"],
  ["2026-11-30 08:00"],
  [scriptDate("2026-11-30T04:00:00Z")],
  ["2026-11-29 12:00"],
  ["2026-12-07 01:00"],
  ["Thu Dec 10 2026 15:00:00 GMT-0500 (Eastern Standard Time)"],
  [""],
  [scriptDate("2026-11-01T15:00:00Z")]
];
const mixedWeek = post({ action: "week_count" });
const mixedStamps = sandbox.pantrySignupStamps();
check(mixedWeek && mixedWeek.count === 4, "sheet dates and text times count in the 7-day Eastern window");
check(mixedStamps.indexOf("") === -1 && mixedStamps.indexOf("2026-12-06 22:00") !== -1 && mixedStamps.indexOf("2026-12-06 23:30") !== -1 && mixedStamps.indexOf("2026-11-29 23:00") !== -1, "a sheet date is read as Eastern time");
check(mixedStamps.indexOf("2026-12-07 03:00") === -1 && mixedStamps.indexOf("2026-11-30 04:00") === -1, "a sheet date is not read as UTC");
sandbox.Utilities.formatDate = savedFormat;
settings["Sign-up log"].rows = logRows;
meats["Saved meats"].rows = [["name"], ["Oxtail"], ["Shrimp"], ["Rotisserie Chicken"], ["Fish Fillets"], ["Frozen Beef and Potatoes"], ["Mild Sausage"]];
meats.Today.rows = [["name", "out"]];
const emptyToday = post({ action: "meats_state" });
check(emptyToday && emptyToday.ok && emptyToday.saved.length === 6 && emptyToday.today.length === 0, "an empty Today tab still lists every saved meat");

check(sandbox.pantryHookGet({ parameter: { action: "contacts_list" } }) === null, "contacts are not a public read");
const denied = JSON.parse(sandbox.pantryHookPost({ parameter: { action: "contacts_list", volunteer_code: "wrong words here", device_id: "codetest01" } }).getContent());
check(denied.ok === false && JSON.stringify(denied).indexOf("Example Creek") === -1, "a wrong code does not get contacts");
const addedContact = post({
  action: "contacts_save",
  group: "Store",
  location: "Example Creek",
  name: "Example Test Store",
  phone: "606-555-0100",
  role: "Example Dollar",
  pickup: "Tuesday",
  notes: "Example note"
});
check(addedContact && addedContact.ok === true && !addedContact.warning, "the example store phone is 10 digits");
const contactList = post({ action: "contacts_list" });
const exampleStore = contactList.contacts.filter((item) => item.location === "Example Creek")[0];
check(exampleStore && exampleStore.name === "Example Test Store" && exampleStore.phone === "6065550100", "Example Creek keeps Example Test Store and the digits");
const storedPhone = settings.Contacts.rows.map((row) => row[4]).join(" ");
check(storedPhone.indexOf("6065550100") !== -1 && storedPhone.indexOf("606-555-0100") === -1, "the sheet stores digits only");
const risky = post({ action: "contacts_save", group: "Store", location: "=Bee", name: "Example Person", phone: "6065550100", role: "Example Dollar" });
const riskyRow = settings.Contacts.rows[settings.Contacts.rows.length - 1];
check(risky && String(riskyRow[2]).indexOf("'=") === 0, "a location cannot start a formula");
const editedContact = post({
  action: "contacts_save",
  id: exampleStore.id,
  group: "Store",
  location: "Example Creek",
  name: "Example Test Store",
  phone: "606-555-0100",
  role: "Example Dollar",
  pickup: "Tue and Fri"
});
check(editedContact && editedContact.ok === true, "edit keeps Example Creek");
const removedContact = post({ action: "contacts_remove", id: exampleStore.id });
check(removedContact && removedContact.ok === true && removedContact.contacts.every((item) => item.id !== exampleStore.id), "delete moves Example Creek off the list");
const undoneContact = post({ action: "contacts_undo", id: exampleStore.id });
check(undoneContact && undoneContact.contacts.some((item) => item.id === exampleStore.id && item.location === "Example Creek"), "undo puts Example Creek back");
const contactLog = JSON.stringify(help["Change log"].rows);
check(contactLog.indexOf("add contact") !== -1 && contactLog.indexOf("Example Test Store") !== -1 && contactLog.indexOf("6065550100") === -1, "the change log names the contact and not the phone");

const printed = post({ action: "meats_done", meats: "Oxtail" });
check(printed && printed.docUrl === "https://docs.google.com/document/d/example-test", "Done returns the Doc link");
check(files.doc1.name === "Today's Meats - Thu Dec 3, 2026", "the meats doc is named with the date");
check(images.length === 32 && images.every((blob) => blob.bytes[0] === 137 && blob.bytes[1] === 80), "four Doc pages each have eight frame pictures");
check(sandbox.pageBreaks === 3, "the Doc puts a page break between the four sheets");
check(sandbox.imageWidths.some((width) => width >= 90), "Doc corner art is at least 1.25 inches");
check(sandbox.fontSizes.indexOf(28) !== -1 && sandbox.fontSizes.indexOf(26) !== -1 && sandbox.fontSizes.indexOf(24) !== -1, "the Doc date is 28pt, the rule is 26pt, and the items are 24pt");
check(sandbox.docLines.filter((line) => line === "Pick 2 meats. Please choose 2 different ones.").length === 4, "the meat rule is on every Doc page");
check(sandbox.fontColors.every((color) => color === "#000000"), "Doc text is black");
const printedAgain = post({ action: "meats_done", meats: "Oxtail" });
check(printedAgain && printedAgain.docUrl === printed.docUrl && sandbox.docCreates === 1, "Done again overwrites today's Doc");

for (let i = 0; i < 5; i++) post({ action: "check", volunteer_code: "wrong words here", device_id: "lockedphone" });
const locked = post({ action: "check", volunteer_code: "apple river chair", device_id: "lockedphone" });
const open = post({ action: "check", volunteer_code: "apple river chair", device_id: "otherphone" });
check(locked && locked.ok === false && open && open.ok === true, "five wrong tries lock one device");

if (failed) process.exit(1);
console.log("built script checks passed");
