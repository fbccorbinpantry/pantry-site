import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const PantryDash = require("../apps-script/logic.js");

function check(condition, message) {
  if (!condition) {
    console.error("FAIL:", message);
    process.exitCode = 1;
    return;
  }
  console.log("ok:", message);
}

const fuzzy = PantryDash.suggestMeat("ox tial", PantryDash.SEED_MEATS);
check(fuzzy.needsConfirm === true && fuzzy.match === "Oxtail", "fuzzy match asks before changing ox tial");
check(PantryDash.suggestMeat("Oxtail", PantryDash.SEED_MEATS).needsConfirm === false, "an exact meat is not rewritten");
check(PantryDash.titleCase("mild sausage") === "Mild Sausage", "meats are title case");

check(PantryDash.codesMatch("  Apple   River Chair ", "apple river chair"), "code check ignores case and extra spaces");
check(PantryDash.codesMatch("apple river chair", "apple river table") === false, "a wrong code does not pass");
check(PantryDash.lockState(5, 5).locked === true && PantryDash.lockState(4, 5).locked === false, "lockout starts on the fifth miss");

check(PantryDash.escapeHtml("<b>&") === "&lt;b&gt;&amp;", "HTML is escaped");
check(PantryDash.sheetSafe("=1+1") === "'=1+1" && PantryDash.sheetSafe("+cmd") === "'+cmd" && PantryDash.sheetSafe("-1") === "'-1" && PantryDash.sheetSafe("@sum") === "'@sum", "sheet values cannot start a formula");

const thursday = { year: 2026, month: 12, day: 3, weekday: 4 };
check(PantryDash.windowOpen(Object.assign({}, thursday, { hour: 11, minute: 49 })) === false, "11:49 is before the meats list");
check(PantryDash.windowOpen(Object.assign({}, thursday, { hour: 11, minute: 50 })) === true, "11:50 opens the meats list");
check(PantryDash.windowOpen(Object.assign({}, thursday, { hour: 13, minute: 59 })) === true, "the list stays up until closing");
check(PantryDash.windowOpen(Object.assign({}, thursday, { hour: 14, minute: 0 })) === false, "2:00 PM closes the meats list");
check(PantryDash.windowOpen({ year: 2026, month: 12, day: 4, weekday: 5, hour: 12, minute: 0 }) === false, "Friday has no meats list");
check(PantryDash.windowOpen({ year: 2026, month: 12, day: 31, weekday: 4, hour: 12, minute: 0 }) === false, "a 5th Thursday stays closed");
const eve = { year: 2026, month: 12, day: 24, weekday: 4, hour: 12, minute: 0 };
check(PantryDash.windowOpen(eve, 14 * 60, [], [{ date: "2026-12-24", open: false, reason: "Christmas Eve" }]) === false, "a holiday on the schedule hides the meats");
check(PantryDash.windowOpen(eve, 14 * 60, [], null) === true, "without a schedule a regular Thursday stays open");

check(JSON.stringify(PantryDash.easterSunday(2024)) === JSON.stringify({ year: 2024, month: 3, day: 31 }), "Easter 2024");
check(JSON.stringify(PantryDash.easterSunday(2025)) === JSON.stringify({ year: 2025, month: 4, day: 20 }), "Easter 2025");
check(JSON.stringify(PantryDash.easterSunday(2026)) === JSON.stringify({ year: 2026, month: 4, day: 5 }), "Easter 2026");
check(JSON.stringify(PantryDash.easterSunday(2027)) === JSON.stringify({ year: 2027, month: 3, day: 28 }), "Easter 2027");
check(PantryDash.seasonFor({ year: 2026, month: 4, day: 5 }) === "easter", "Easter Sunday uses eggs and flowers");
check(PantryDash.seasonFor({ year: 2026, month: 10, day: 31 }) === "halloween", "October uses pumpkins");
check(PantryDash.seasonFor({ year: 2026, month: 11, day: 26 }) === "thanksgiving", "Thanksgiving week is marked");
check(PantryDash.seasonFor({ year: 2026, month: 12, day: 25 }) === "winter", "Christmas uses snow and trees");

check(PantryDash.looksLikePantry("Welcome to our food pantry distribution") === true, "a food pantry page is blocked");
check(PantryDash.looksLikePantry("County health department WIC clinic") === false, "a clinic page is not a pantry");
check(PantryDash.countRecentTabs(["2026-12-01", "2026-12-06", "Notes"], "2026-12-06", 7) === 2, "this week counts dated sign-up tabs");

const lines = PantryDash.docLines("Thursday, December 10, 2026", ["Oxtail"]);
check(lines[0] === "Today's Meats" && lines[1] === "Thursday, December 10, 2026" && lines.indexOf("While supplies last") > 0 && lines.indexOf("Oxtail") > 0, "the print page lists the meats and the full date");
check(PantryDash.meatDateLabel({ year: 2026, month: 12, day: 10, weekday: 4 }) === "Thursday, December 10, 2026", "the meat sheet date includes the weekday");
check(PantryDash.meatDocTitle({ year: 2026, month: 12, day: 10, weekday: 4 }) === "Today's Meats - Thu Dec 10, 2026", "the meat doc name includes the short date");
check(PantryDash.KY_COUNTIES.indexOf("Grayson") === -1 && PantryDash.KY_COUNTIES.indexOf("Whitley") !== -1 && PantryDash.KY_COUNTIES.indexOf("LaRue") !== -1, "county names match the Oasis list");
const cols = PantryDash.signupColumns();
check(cols.indexOf("county") > cols.indexOf("state") && cols.indexOf("county") < cols.indexOf("income_monthly"), "county sits with identification");
check(cols.indexOf("snap") > cols.indexOf("income_monthly") && cols.indexOf("snap") < cols.indexOf("gender"), "SNAP sits with income");
check(cols.indexOf("ethnicity") > cols.indexOf("gender") && cols.indexOf("phone_type") < cols.indexOf("county"), "ethnicity sits with demographics and phone type with identification");
check(PantryDash.signupAccepts({ form_version: "2", first_name: "Example", last_name: "Test", street: "1 Example St", city: "Corbin", state: "KY", zip: "40701", household_size: "2", county: "Whitley", ethnicity: "Prefer not to answer", phone_type: "Cell" }) === true, "an example sign-up with county and ethnicity is accepted");
check(PantryDash.signupAccepts({ form_version: "2", first_name: "Example", last_name: "Test", street: "1 Example St", city: "Corbin", state: "KY", zip: "40701", household_size: "2", county: "Whitley" }) === false, "ethnicity is required");
check(PantryDash.signupAccepts({ form_version: "2", first_name: "Example", last_name: "Test", street: "1 Example St", city: "Corbin", state: "KY", zip: "40701", household_size: "2", county: "Grayson", ethnicity: "Prefer not to answer" }) === false, "Grayson is not a county choice");

const requestSrc = readFileSync(new URL("../apps-script/request.js", import.meta.url), "utf8");
const helpers = new Function("PantryDash", requestSrc + "\nreturn { pantryHandle };")(PantryDash);

function memoryCache() {
  const store = {};
  return {
    get: function (key) { return store[key]; },
    put: function (key, value) { store[key] = value; }
  };
}

const closedDeps = {
  cache: memoryCache(),
  closeMinutes: 14 * 60,
  closedDays: [],
  nowParts: function () { return { year: 2026, month: 12, day: 4, weekday: 5, hour: 12, minute: 0 }; },
  readToday: function () { return [{ name: "Example Oxtail", out: false }]; },
  readSetting: function () { return ""; }
};
const closed = helpers.pantryHandle({ action: "meats_public" }, closedDeps);
check(closed.windowOpen === false && closed.items.length === 0, "the public endpoint hides meats outside the window");

const quiet = helpers.pantryHandle({ action: "check", website: "https://spam.example", volunteer_code: "nope" }, closedDeps);
check(quiet.ok === true && !quiet.error, "a honeypot answer looks like success");

const gateDeps = {
  cache: memoryCache(),
  readSetting: function (key) { return key === "volunteer_code" ? "apple river chair" : ""; }
};
for (let i = 0; i < 5; i++) helpers.pantryHandle({ action: "check", volunteer_code: "wrong code words" }, gateDeps);
const locked = helpers.pantryHandle({ action: "check", volunteer_code: "apple river chair" }, gateDeps);
check(locked.ok === false && /wait 10 minutes/.test(locked.error), "five wrong codes lock that device");
const otherDevice = helpers.pantryHandle({ action: "check", volunteer_code: "apple river chair", device_id: "phoneaaaa" }, gateDeps);
check(otherDevice.ok === true, "a different device is not locked");
const crowd = {
  cache: memoryCache(),
  readSetting: function (key) { return key === "volunteer_code" ? "apple river chair" : ""; }
};
for (let n = 0; n < 100; n++) {
  helpers.pantryHandle({ action: "check", volunteer_code: "wrong code words", device_id: "device" + String(n).padStart(4, "0") }, crowd);
}
const stopped = helpers.pantryHandle({ action: "check", volunteer_code: "apple river chair", device_id: "freshphone" }, crowd);
check(stopped.ok === false && /hour/.test(stopped.error), "100 wrong tries lock every device");
check(PantryDash.countRecentStamps(["2026-12-01 09:00", "2026-12-06 10:00", "2026-11-01 10:00"], "2026-12-06", 7) === 2, "this week counts sign-up times");

let mailed = false;
let savedNames = [];
const meatDeps = {
  cache: memoryCache(),
  nowParts: function () { return { year: 2026, month: 4, day: 5, weekday: 0, hour: 10, minute: 0 }; },
  dateLabel: function () { return "April 5, 2026"; },
  readSetting: function (key) {
    if (key === "volunteer_code") return "apple river chair";
    if (key === "meats_email_enabled") return "no";
    return "";
  },
  readSaved: function () { return ["Oxtail"]; },
  addSaved: function () {},
  readToday: function () { return []; },
  writeToday: function (names) { savedNames = names; },
  writeDoc: function () { return "https://docs.google.com/document/d/example-test"; },
  sendReadyEmail: function () { mailed = true; }
};
const typed = helpers.pantryHandle({ action: "meats_add", volunteer_code: "apple river chair", meat: "ox tial" }, meatDeps);
check(typed.needsConfirm === true && typed.match === "Oxtail", "the add endpoint asks before it changes a meat");
const kept = helpers.pantryHandle({ action: "meats_add", volunteer_code: "apple river chair", meat: "ox tial", confirm: "Oxtail" }, meatDeps);
check(kept.ok === true && kept.name === "Oxtail", "a volunteer can confirm the suggestion");
const done = helpers.pantryHandle({ action: "meats_done", volunteer_code: "apple river chair", meats: "oxtail|=cmd" }, meatDeps);
check(done.ok === true && mailed === false && savedNames[1] === "'=cmd", "Done saves a safe sheet value and does not email");

const gasSrc = readFileSync(new URL("../apps-script/gas.js", import.meta.url), "utf8");
check(!/AIza|GEMINI_API_KEY\s*=\s*['\"][A-Za-z0-9]/.test(requestSrc + gasSrc), "no API key is stored in the script");

const row = PantryDash.entryToRow({
  id: "help-001",
  topic: "food",
  topicTitle: "Food",
  name: "=bad",
  text: "Example help",
  counties: ["whitley"],
  links: [{ label: "Example", href: "https://example.com/help" }],
  phones: ["(606) 555-0100"],
  lines: [],
  texts: []
});
const back = PantryDash.rowToEntry(row);
check(row[3].indexOf("'=") === 0 && back.name === "=bad" && back.links[0].href === "https://example.com/help", "a help row keeps its fields and cannot start a formula");
check(PantryDash.groupLinks([back])[0].entries.length === 1, "listings stay in their topic");

const linkDeps = {
  cache: memoryCache(),
  readSetting: function (key) { return key === "volunteer_code" ? "apple river chair" : ""; },
  readLinks: function () { return []; },
  fetchPage: function () { return { text: "Our food pantry gives free groceries every Thursday." }; },
  askModel: function () { throw new Error("should not call the model"); }
};
const blockedLink = helpers.pantryHandle({
  action: "links_draft",
  volunteer_code: "apple river chair",
  url: "https://example.com/pantry"
}, linkDeps);
check(blockedLink.blocked === true, "a food pantry page is blocked before it can be saved");
const emptyLinks = helpers.pantryHandle({ action: "links_public" }, linkDeps);
check(emptyLinks.ok === false, "an empty link sheet falls back to the site file");
linkDeps.fetchPage = function () { return { text: "Example clinic hours for checkups." }; };
linkDeps.askModel = function () {
  return { name: "Example Clinic", text: "Call for a checkup.", phones: "(606) 555-0100", website: "https://example.com/clinic", topic: "health", counties: "whitley" };
};
const draft = helpers.pantryHandle({
  action: "links_draft",
  volunteer_code: "apple river chair",
  url: "https://example.com/clinic"
}, linkDeps);
check(draft.ok === true && draft.note === "Filled in by AI. Please check it." && draft.draft.name === "Example Clinic", "a safe page comes back for a person to check");

const recipeHtml = "<script type=\"application/ld+json\">{\"@type\":\"Recipe\",\"name\":\"Example Bean Soup\",\"recipeYield\":\"4\",\"recipeIngredient\":[\"1 can example beans\",\"1 example onion\"],\"recipeInstructions\":[\"Heat the pot.\",\"Stir.\"],\"image\":\"https://example.com/photo.jpg\"}</script>";
const fromLd = PantryDash.recipeFromJsonLd(recipeHtml);
const recipeMd = PantryDash.recipeMarkdown(Object.assign({ sourceUrl: "https://example.com/recipe" }, fromLd));
check(fromLd && fromLd.ingredients.length === 2 && recipeMd.indexOf("photo.jpg") === -1 && recipeMd.indexOf("Original recipe:") !== -1, "a linked recipe keeps the source and leaves out the photo");
check(PantryDash.recipeFromText("Cook something tasty") === null, "messy text is not treated as a finished recipe");
const pdfWords = PantryDash.extractPdfText("(Example Bean Soup)(Ingredients)(1 can example beans)(1 example onion)(Steps)(Heat the pot.)");
check(pdfWords.indexOf("example beans") !== -1 && PantryDash.recipeFromText(pdfWords).steps[0] === "Heat the pot.", "pdf text is read before asking the model");

const recipeDeps = {
  cache: memoryCache(),
  readSetting: function (key) { return key === "volunteer_code" ? "apple river chair" : ""; },
  fetchPage: function () { return { html: recipeHtml, text: "" }; },
  askRecipe: function () { throw new Error("json-ld should not ask"); },
  askRecipeImage: function () { return { title: "Example Photo Soup", ingredients: ["1 example bean", "1 example onion"], steps: ["Heat."] }; },
  decodeFile: function (value) { return value; },
  textFromDoc: function () { return ""; },
  savePending: function (markdown) { recipeDeps.saved = markdown; return "https://drive.google.com/file/d/example-test"; }
};
const linked = helpers.pantryHandle({ action: "recipes_draft", volunteer_code: "apple river chair", url: "https://example.com/recipe" }, recipeDeps);
check(linked.ok === true && linked.markdown.indexOf("photo.jpg") === -1, "the draft endpoint uses the page recipe data");
let photoAsked = false;
const photoDeps = Object.assign({}, recipeDeps, {
  cache: memoryCache(),
  askRecipeImage: function () { photoAsked = true; return { title: "Example Photo Soup", ingredients: ["1 example bean", "1 example onion"], steps: ["Heat."] }; }
});
const photo = helpers.pantryHandle({ action: "recipes_draft", volunteer_code: "apple river chair", file: "abc", mime: "image/png" }, photoDeps);
check(photo.ok === true && photoAsked === true, "a photo uses the model");
const limitDeps = Object.assign({}, recipeDeps, { cache: memoryCache() });
var limitResult = { ok: true };
for (var n = 0; n < 9; n++) {
  limitResult = helpers.pantryHandle({
    action: "recipes_draft",
    volunteer_code: "apple river chair",
    text: "Example Bean Soup\nIngredients\n1 can example beans\n1 example onion\nSteps\nHeat the pot."
  }, limitDeps);
}
check(limitResult.ok === false, "too many recipes in a short time are refused");
helpers.pantryHandle({
  action: "recipes_save",
  volunteer_code: "apple river chair",
  markdown: "# Example Bean Soup\n![photo](https://example.com/photo.jpg)\n"
}, recipeDeps);
check(recipeDeps.saved.indexOf("photo.jpg") === -1 && recipeDeps.saved.indexOf("# Example Bean Soup") === 0, "a saved recipe drops a copied photo");

if (process.exitCode) process.exit(process.exitCode);
console.log("dashboard logic checks passed");
