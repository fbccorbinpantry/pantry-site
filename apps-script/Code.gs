/* Pure helpers for the pantry dashboard. No Google services here.
   The build pastes this into Code.gs. Keep this file plain ASCII. */

var PantryDash = (function () {
  var SEED_MEATS = [
    "Oxtail",
    "Shrimp",
    "Rotisserie Chicken",
    "Fish Fillets",
    "Frozen Beef and Potatoes",
    "Mild Sausage"
  ];

  var COMMON_MEATS = [
    "Chicken", "Rotisserie Chicken", "Whole Chicken", "Chicken Breast", "Chicken Thighs",
    "Chicken Wings", "Chicken Legs", "Drumsticks", "Ground Chicken", "Canned Chicken",
    "Turkey", "Ground Turkey", "Cornish Hen", "Duck",
    "Beef", "Ground Beef", "Beef Roast", "Chuck Roast", "Steak", "Oxtail",
    "Beef Stew Meat", "Frozen Beef and Potatoes", "Brisket", "Hamburger", "Liver",
    "Meatballs", "Meatloaf", "Beef Links",
    "Pork", "Pork Chops", "Pork Roast", "Ham", "Mild Sausage", "Sausage",
    "Pork Sausage", "Breakfast Sausage", "Bacon", "Ribs", "Kielbasa", "Chorizo",
    "Polish Sausage", "Pepperoni", "Salami", "Bologna", "Hot Dogs", "Spam",
    "Vienna Sausage", "Potted Meat",
    "Fish", "Fish Fillets", "Catfish", "Tilapia", "Salmon", "Tuna",
    "Canned Tuna", "Canned Salmon", "Shrimp", "Crab",
    "Eggs", "Venison", "Lamb"
  ];

  function lettersOnly(value) {
    return String(value || "").toLowerCase().replace(/[^a-z]/g, "");
  }

  function collapseSpaces(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function normalizeCode(value) {
    return collapseSpaces(value).toLowerCase();
  }

  function codesMatch(entered, stored) {
    var a = normalizeCode(entered);
    var b = normalizeCode(stored);
    if (!a || !b) return false;
    return a === b;
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sheetSafe(value) {
    var text = String(value == null ? "" : value);
    if (/^[=+\-@\t\r]/.test(text)) return "'" + text;
    return text;
  }

  function titleCase(value) {
    var text = collapseSpaces(value);
    if (!text) return "";
    return text.split(" ").map(function (word) {
      if (!word) return word;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    }).join(" ");
  }

  function levenshtein(a, b) {
    var left = lettersOnly(a);
    var right = lettersOnly(b);
    var rows = left.length + 1;
    var cols = right.length + 1;
    var grid = [];
    var r;
    var c;
    for (r = 0; r < rows; r++) {
      grid[r] = [];
      for (c = 0; c < cols; c++) grid[r][c] = 0;
      grid[r][0] = r;
    }
    for (c = 0; c < cols; c++) grid[0][c] = c;
    for (r = 1; r < rows; r++) {
      for (c = 1; c < cols; c++) {
        var cost = left.charAt(r - 1) === right.charAt(c - 1) ? 0 : 1;
        var del = grid[r - 1][c] + 1;
        var ins = grid[r][c - 1] + 1;
        var sub = grid[r - 1][c - 1] + cost;
        grid[r][c] = Math.min(del, ins, sub);
      }
    }
    return grid[left.length][right.length];
  }

  function uniqueNames(list) {
    var seen = {};
    var out = [];
    (list || []).forEach(function (name) {
      var clean = titleCase(name);
      var key = lettersOnly(clean);
      if (!key || seen[key]) return;
      seen[key] = true;
      out.push(clean);
    });
    return out;
  }

  function meatCatalog(saved) {
    return uniqueNames((saved || []).concat(COMMON_MEATS));
  }

  function exactMeat(input, catalog) {
    var key = lettersOnly(input);
    var found = "";
    catalog.forEach(function (name) {
      if (!found && lettersOnly(name) === key) found = name;
    });
    return found;
  }

  function suggestMeat(input, saved) {
    var typed = collapseSpaces(input);
    var catalog = meatCatalog(saved);
    if (!lettersOnly(typed)) return { suggestions: [], match: "", needsConfirm: false };
    var exact = exactMeat(typed, catalog);
    if (exact && lettersOnly(exact) === lettersOnly(typed)) {
      return { suggestions: [exact], match: exact, needsConfirm: false };
    }
    var ranked = catalog.map(function (name) {
      return { name: name, distance: levenshtein(typed, name) };
    }).filter(function (item) {
      return item.distance <= 2 || (lettersOnly(typed).length >= 3 && lettersOnly(item.name).indexOf(lettersOnly(typed)) !== -1);
    });
    ranked.sort(function (a, b) { return a.distance - b.distance; });
    var suggestions = [];
    ranked.forEach(function (item) {
      if (suggestions.length < 5 && suggestions.indexOf(item.name) === -1) suggestions.push(item.name);
    });
    var close = ranked.length && ranked[0].distance <= 2 ? ranked[0].name : "";
    var needsConfirm = !!(close && lettersOnly(close) !== lettersOnly(typed));
    return { suggestions: suggestions, match: close, needsConfirm: needsConfirm };
  }

  function easterSunday(year) {
    var a = year % 19;
    var b = Math.floor(year / 100);
    var c = year % 100;
    var d = Math.floor(b / 4);
    var e = b % 4;
    var f = Math.floor((b + 8) / 25);
    var g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30;
    var i = Math.floor(c / 4);
    var k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7;
    var m = Math.floor((a + 11 * h + 22 * l) / 451);
    var month = Math.floor((h + l - 7 * m + 114) / 31);
    var day = ((h + l - 7 * m + 114) % 31) + 1;
    return { year: year, month: month, day: day };
  }

  function ymdNumber(parts) {
    return parts.year * 10000 + parts.month * 100 + parts.day;
  }

  function addDays(parts, days) {
    var date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
    date.setUTCDate(date.getUTCDate() + days);
    return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
  }

  function seasonFor(parts) {
    var easter = easterSunday(parts.year);
    var start = ymdNumber(addDays(easter, -3));
    var end = ymdNumber(addDays(easter, 7));
    var today = ymdNumber(parts);
    if (today >= start && today <= end) return "easter";
    if (parts.month === 11 && parts.day >= 20 && parts.day <= 30) return "thanksgiving";
    if (parts.month === 10) return "halloween";
    if (parts.month === 12 || (parts.month === 1 && parts.day <= 6)) return "winter";
    if (parts.month >= 6 && parts.month <= 8) return "summer";
    return "spring";
  }

  function isFifthThursday(parts) {
    return parts.weekday === 4 && parts.day >= 29;
  }

  function ymdOf(parts) {
    var month = Number(parts.month);
    var day = Number(parts.day);
    return parts.year + "-" + (month < 10 ? "0" : "") + month + "-" + (day < 10 ? "0" : "") + day;
  }

  function dayIsOpen(parts, scheduleDays) {
    if (!parts) return false;
    var ymd = ymdOf(parts);
    var fromFeed = null;
    (scheduleDays || []).forEach(function (day) {
      if (day && day.date === ymd) fromFeed = day;
    });
    if (parts.weekday !== 4) return false;
    if (isFifthThursday(parts)) return false;
    if (fromFeed && fromFeed.open === false) return false;
    return true;
  }

  function windowOpen(parts, closeMinutes, closedDays, scheduleDays) {
    if (!dayIsOpen(parts, scheduleDays)) return false;
    var ymd = ymdOf(parts);
    if ((!scheduleDays || !scheduleDays.length) && closedDays && closedDays.indexOf(ymd) !== -1) return false;
    var minutes = parts.hour * 60 + parts.minute;
    var closeAt = typeof closeMinutes === "number" ? closeMinutes : 14 * 60;
    return minutes >= (11 * 60 + 50) && minutes < closeAt;
  }

  function lockState(fails, limit) {
    var max = typeof limit === "number" ? limit : 5;
    return { locked: fails >= max, fails: fails, limit: max };
  }

  function docLines(dateLabel, meats) {
    var lines = ["Today's Meats", dateLabel, ""];
    (meats || []).forEach(function (name) {
      lines.push(name);
    });
    lines.push("");
    lines.push("While supplies last");
    return lines;
  }

  var WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function meatDateLabel(parts) {
    return WEEKDAYS[parts.weekday] + ", " + MONTHS[parts.month - 1] + " " + parts.day + ", " + parts.year;
  }

  function meatDocTitle(parts) {
    return "Today's Meats - " + WEEKDAYS_SHORT[parts.weekday] + " " + MONTHS_SHORT[parts.month - 1] + " " + parts.day + ", " + parts.year;
  }

  var KY_COUNTIES = "Adair|Allen|Anderson|Ballard|Barren|Bath|Bell|Boone|Bourbon|Boyd|Boyle|Bracken|Breathitt|Breckinridge|Bullitt|Butler|Caldwell|Calloway|Campbell|Carlisle|Carroll|Carter|Casey|Christian|Clark|Clay|Clinton|Crittenden|Cumberland|Daviess|Edmonson|Elliott|Estill|Fayette|Fleming|Floyd|Franklin|Fulton|Gallatin|Garrard|Grant|Graves|Green|Greenup|Hancock|Hardin|Harlan|Harrison|Hart|Henderson|Henry|Hickman|Hopkins|Jackson|Jefferson|Jessamine|Johnson|Kenton|Knott|Knox|LaRue|Laurel|Lawrence|Lee|Leslie|Letcher|Lewis|Lincoln|Livingston|Logan|Lyon|Madison|Magoffin|Marion|Marshall|Martin|Mason|McCracken|McCreary|McLean|Meade|Menifee|Mercer|Metcalfe|Monroe|Montgomery|Morgan|Muhlenberg|Nelson|Nicholas|Ohio|Oldham|Owen|Owsley|Pendleton|Perry|Pike|Powell|Pulaski|Robertson|Rockcastle|Rowan|Russell|Scott|Shelby|Simpson|Spencer|Taylor|Todd|Trigg|Trimble|Union|Warren|Washington|Wayne|Webster|Whitley|Wolfe|Woodford".split("|");
  var OUTSIDE_KY = "x Other State(s)";
  var ETHNICITY = ["African American/Black", "Asian", "Caucasian/White", "Hispanic/Latino", "Middle Eastern", "Native American", "Pacific Islander", "North African", "Native Alaskan", "Native Hawaiian", "Other Multi-racial", "Prefer not to answer"];
  var SNAP_VALUES = ["Yes", "No", "Need SNAP Application Assistance", "Prefer not to answer"];

  function pipeListOk(value, allowed) {
    var parts = String(value || "").split("|").map(function (part) { return part.trim(); }).filter(Boolean);
    if (!parts.length) return false;
    for (var i = 0; i < parts.length; i++) {
      if (allowed.indexOf(parts[i]) === -1) return false;
    }
    return true;
  }

  function signupColumns() {
    var cols = [
      "time", "form_lang",
      "first_name", "middle_name", "last_name", "maiden_name", "nickname", "dob", "language",
      "phone", "phone_type", "email",
      "street", "apt", "city", "state", "county", "zip", "zip4", "mailing_address", "address_verified",
      "household_size"
    ];
    for (var n = 1; n <= 10; n++) {
      ["first", "last", "dob", "relationship", "gender", "ethnicity"].forEach(function (key) {
        cols.push("member" + n + "_" + key);
      });
    }
    cols.push(
      "household_disability", "household_military",
      "income_monthly", "certify_read", "snap", "benefits", "other_concerns",
      "gender", "ethnicity", "marital_status", "education", "employment", "housing_type",
      "dietary", "cooks_holiday_meals", "notes"
    );
    return cols;
  }

  function signupValues(params, time) {
    var phoneType = String((params && params.phone_type) || "").trim() || "Cell";
    var cols = signupColumns();
    var values = [];
    for (var i = 0; i < cols.length; i++) {
      var key = cols[i];
      if (key === "time") values.push(time || "");
      else if (key === "phone_type") values.push(phoneType);
      else values.push(String((params && params[key]) || "").trim());
    }
    return values;
  }

  function memberStarted(params, n) {
    var keys = ["first", "last", "dob", "relationship", "gender", "ethnicity"];
    for (var i = 0; i < keys.length; i++) {
      if (String(params["member" + n + "_" + keys[i]] || "").trim()) return true;
    }
    return false;
  }

  function signupAccepts(params) {
    if (!params) return false;
    var required = ["first_name", "last_name", "street", "city", "state", "zip", "household_size", "county", "ethnicity"];
    for (var i = 0; i < required.length; i++) {
      if (!String(params[required[i]] || "").trim()) return false;
    }
    if (!/^[A-Za-z]{2}$/.test(String(params.state || "").trim())) return false;
    var size = Number(params.household_size);
    if (!(size >= 1 && size <= 30)) return false;
    var county = String(params.county || "").trim();
    if (KY_COUNTIES.indexOf(county) === -1 && county !== OUTSIDE_KY) return false;
    if (!pipeListOk(params.ethnicity, ETHNICITY)) return false;
    var snap = String(params.snap || "").trim();
    if (snap && SNAP_VALUES.indexOf(snap) === -1) return false;
    var phoneType = String(params.phone_type || "").trim();
    if (phoneType && phoneType !== "Cell" && phoneType !== "Home") return false;
    var email = String(params.email || "").trim();
    if (email && (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return false;
    for (var n = 1; n <= 10; n++) {
      if (!memberStarted(params, n)) continue;
      if (!String(params["member" + n + "_first"] || "").trim()) return false;
      if (!pipeListOk(params["member" + n + "_ethnicity"], ETHNICITY)) return false;
    }
    return true;
  }

  function countRecentTabs(names, todayYmd, days) {
    var span = typeof days === "number" ? days : 7;
    var today = new Date(todayYmd + "T00:00:00Z");
    var count = 0;
    (names || []).forEach(function (name) {
      var match = String(name || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!match) return;
      var when = new Date(match[1] + "-" + match[2] + "-" + match[3] + "T00:00:00Z");
      var diff = (today.getTime() - when.getTime()) / 86400000;
      if (diff >= 0 && diff < span) count += 1;
    });
    return count;
  }

  function countRecentStamps(stamps, todayYmd, days) {
    var span = typeof days === "number" ? days : 7;
    var today = new Date(todayYmd + "T12:00:00Z");
    var count = 0;
    (stamps || []).forEach(function (stamp) {
      var match = String(stamp || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (!match) return;
      var when = new Date(match[1] + "-" + match[2] + "-" + match[3] + "T12:00:00Z");
      var diff = (today.getTime() - when.getTime()) / 86400000;
      if (diff >= 0 && diff < span) count += 1;
    });
    return count;
  }

  function phoneDigits(value) {
    var digits = String(value || "").replace(/\D/g, "");
    if (digits.length === 11 && digits.charAt(0) === "1") digits = digits.slice(1);
    return digits;
  }

  function formatPhone(value) {
    var digits = phoneDigits(value);
    if (digits.length !== 10) return digits;
    return "(" + digits.slice(0, 3) + ") " + digits.slice(3, 6) + "-" + digits.slice(6);
  }

  function contactGroup(value) {
    return String(value || "") === "Volunteer" ? "Volunteer" : "Store";
  }

  function contactToRow(contact) {
    var group = contactGroup(contact.group);
    return [
      contact.id || "",
      group,
      group === "Store" ? sheetSafe(contact.location || "") : "",
      sheetSafe(contact.name || ""),
      sheetSafe(phoneDigits(contact.phone)),
      sheetSafe(contact.role || ""),
      sheetSafe(contact.pickup || ""),
      sheetSafe(contact.notes || ""),
      contact.updated || ""
    ];
  }

  function rowToContact(row) {
    return {
      id: cleanCell(row[0]),
      group: contactGroup(cleanCell(row[1])),
      location: cleanCell(row[2]),
      name: cleanCell(row[3]),
      phone: phoneDigits(cleanCell(row[4])),
      role: cleanCell(row[5]),
      pickup: cleanCell(row[6]),
      notes: cleanCell(row[7]),
      updated: cleanCell(row[8])
    };
  }

  function deviceKey(value) {
    var text = String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    if (text.length < 8 || text.length > 40) return "none";
    return text;
  }

  function looksLikePantry(text) {
    var value = String(text || "").toLowerCase();
    var hits = 0;
    ["food pantry", "food bank", "free groceries", "food distribution", "client choice pantry"].forEach(function (phrase) {
      if (value.indexOf(phrase) !== -1) hits += 1;
    });
    return hits > 0;
  }

  var HELP_TOPICS = [
    ["food", "Food"],
    ["bills", "Bills"],
    ["housing", "Housing"],
    ["health", "Health"],
    ["jobs", "Jobs"],
    ["family", "Family"],
    ["seniors", "Seniors"],
    ["veterans", "Veterans and disability"],
    ["legal", "Legal help"],
    ["crisis", "Crisis help"],
    ["pets", "Pets"],
    ["other", "Other programs"]
  ];

  function splitParts(value) {
    if (!value) return [];
    return String(value).split(" ;; ").map(function (part) { return part.trim(); }).filter(Boolean);
  }

  function packLinks(links) {
    return (links || []).map(function (item) {
      return String(item.label || "Link") + " | " + String(item.href || "");
    }).join(" ;; ");
  }

  function parseLinks(value) {
    return splitParts(value).map(function (part) {
      var bits = part.split(" | ");
      return { label: bits[0] || "Link", href: bits.slice(1).join(" | ") || bits[0] };
    }).filter(function (item) { return item.href; });
  }

  function packPhones(phones) {
    return (phones || []).map(function (item) {
      if (typeof item === "string") return item;
      return String(item.label || item.number || "") + " | " + String(item.number || "");
    }).join(" ;; ");
  }

  function parsePhones(value) {
    return splitParts(value).map(function (part) {
      if (part.indexOf(" | ") === -1) return part;
      var bits = part.split(" | ");
      return { label: bits[0], number: bits.slice(1).join(" | ") };
    });
  }

  function packTexts(texts) {
    return (texts || []).map(function (item) {
      return [item.label || "Text", item.number || "", item.body || ""].join(" | ");
    }).join(" ;; ");
  }

  function parseTexts(value) {
    return splitParts(value).map(function (part) {
      var bits = part.split(" | ");
      var item = { label: bits[0] || "Text", number: bits[1] || "" };
      if (bits[2]) item.body = bits.slice(2).join(" | ");
      return item;
    }).filter(function (item) { return item.number; });
  }

  function cleanCell(value) {
    return String(value || "").replace(/^'/, "");
  }

  function entryToRow(entry) {
    return [
      entry.id || "",
      entry.topic || "other",
      entry.topicTitle || "",
      sheetSafe(entry.name || ""),
      sheetSafe(entry.text || ""),
      (entry.counties || ["all"]).join(" "),
      sheetSafe(packLinks(entry.links)),
      sheetSafe(packPhones(entry.phones)),
      sheetSafe((entry.lines || []).join(" ;; ")),
      sheetSafe(packTexts(entry.texts))
    ];
  }

  function rowToEntry(row) {
    var topic = cleanCell(row[1] || "other");
    var known = false;
    HELP_TOPICS.forEach(function (item) { if (item[0] === topic) known = true; });
    if (!known) topic = "other";
    return {
      id: cleanCell(row[0]),
      topic: topic,
      topicTitle: cleanCell(row[2]),
      name: cleanCell(row[2 + 1]),
      text: cleanCell(row[4]),
      counties: cleanCell(row[5] || "all").split(/\s+/).filter(Boolean),
      links: parseLinks(cleanCell(row[6])),
      phones: parsePhones(cleanCell(row[7])),
      lines: splitParts(cleanCell(row[8])),
      texts: parseTexts(cleanCell(row[9]))
    };
  }

  function groupLinks(entries) {
    var buckets = {};
    HELP_TOPICS.forEach(function (topic) { buckets[topic[0]] = []; });
    (entries || []).forEach(function (entry) {
      var id = buckets[entry.topic] ? entry.topic : "other";
      buckets[id].push(entry);
    });
    return HELP_TOPICS.map(function (topic) {
      return { id: topic[0], title: topic[1], entries: buckets[topic[0]] };
    });
  }

  function stripPage(html) {
    return String(html || "")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 12000);
  }

  function findRecipeNode(data) {
    if (!data) return null;
    if (Array.isArray(data)) {
      for (var i = 0; i < data.length; i++) {
        var found = findRecipeNode(data[i]);
        if (found) return found;
      }
      return null;
    }
    var type = data["@type"];
    var types = Array.isArray(type) ? type.join(" ") : String(type || "");
    if (types.indexOf("Recipe") !== -1 && data.name) return data;
    if (data["@graph"]) return findRecipeNode(data["@graph"]);
    return null;
  }

  function stepText(step) {
    if (!step) return "";
    if (typeof step === "string") return collapseSpaces(step);
    return collapseSpaces(step.text || step.name || "");
  }

  function recipeFromJsonLd(html) {
    var re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    var match;
    while ((match = re.exec(String(html || "")))) {
      try {
        var node = findRecipeNode(JSON.parse(match[1]));
        if (!node) continue;
        var ingredients = (node.recipeIngredient || []).map(collapseSpaces).filter(Boolean);
        var steps = (Array.isArray(node.recipeInstructions) ? node.recipeInstructions : []).map(stepText).filter(Boolean);
        if (!ingredients.length || !steps.length) continue;
        return {
          title: collapseSpaces(node.name),
          summary: collapseSpaces(node.description || ""),
          servings: collapseSpaces(String(node.recipeYield || "")),
          ingredients: ingredients,
          steps: steps
        };
      } catch (error) { /* try the next block */ }
    }
    return null;
  }

  function recipeFromText(text) {
    var lines = String(text || "").split(/\n/).map(collapseSpaces).filter(Boolean);
    if (lines.length < 4) return null;
    var title = lines[0].replace(/^#+\s*/, "");
    var mode = "";
    var ingredients = [];
    var steps = [];
    lines.slice(1).forEach(function (line) {
      var lower = line.toLowerCase();
      if (lower.indexOf("ingredient") === 0) { mode = "in"; return; }
      if (lower.indexOf("step") === 0 || lower.indexOf("direction") === 0 || lower.indexOf("instruction") === 0) { mode = "step"; return; }
      var bullet = line.replace(/^([-*]|\d+[.)])\s*/, "");
      if (mode === "in" && bullet) ingredients.push(bullet);
      if (mode === "step" && bullet) steps.push(bullet);
    });
    if (ingredients.length < 2 || !steps.length) return null;
    return { title: title, summary: "", servings: "", ingredients: ingredients, steps: steps };
  }

  function extractPdfText(raw) {
    var parts = String(raw || "").match(/\((?:\\\)|[^)]){3,}\)/g) || [];
    return parts.map(function (part) { return part.slice(1, -1).replace(/\\n/g, "\n"); }).join("\n");
  }

  function recipeMarkdown(recipe) {
    var lines = ["# " + collapseSpaces(recipe.title || "Recipe")];
    if (recipe.summary) lines.push("", "*" + collapseSpaces(recipe.summary) + "*");
    if (recipe.servings) lines.push("", "Serves " + collapseSpaces(String(recipe.servings)).replace(/^serves\s+/i, "") + ".");
    lines.push("", "## Ingredients");
    (recipe.ingredients || []).forEach(function (item) { lines.push("- " + collapseSpaces(item)); });
    lines.push("", "## Steps");
    (recipe.steps || []).forEach(function (step, index) { lines.push((index + 1) + ". " + collapseSpaces(step)); });
    lines.push("", "## Pantry notes", "- Use what you have. A different bean or vegetable is fine.");
    if (recipe.sourceUrl) lines.push("", "Original recipe: " + collapseSpaces(recipe.sourceUrl));
    return lines.join("\n").replace(/!\[[^\]]*\]\([^)]*\)/g, "");
  }

  function topicOk(topic) {
    var found = "other";
    HELP_TOPICS.forEach(function (item) { if (item[0] === topic) found = item[0]; });
    return found;
  }

  return {
    SEED_MEATS: SEED_MEATS,
    COMMON_MEATS: COMMON_MEATS,
    normalizeCode: normalizeCode,
    codesMatch: codesMatch,
    escapeHtml: escapeHtml,
    sheetSafe: sheetSafe,
    titleCase: titleCase,
    suggestMeat: suggestMeat,
    meatCatalog: meatCatalog,
    easterSunday: easterSunday,
    seasonFor: seasonFor,
    windowOpen: windowOpen,
    dayIsOpen: dayIsOpen,
    countRecentStamps: countRecentStamps,
    deviceKey: deviceKey,
    lockState: lockState,
    docLines: docLines,
    meatDateLabel: meatDateLabel,
    meatDocTitle: meatDocTitle,
    KY_COUNTIES: KY_COUNTIES,
    OUTSIDE_KY: OUTSIDE_KY,
    ETHNICITY: ETHNICITY,
    SNAP_VALUES: SNAP_VALUES,
    signupColumns: signupColumns,
    signupValues: signupValues,
    signupAccepts: signupAccepts,
    countRecentTabs: countRecentTabs,
    looksLikePantry: looksLikePantry,
    HELP_TOPICS: HELP_TOPICS,
    entryToRow: entryToRow,
    rowToEntry: rowToEntry,
    groupLinks: groupLinks,
    stripPage: stripPage,
    topicOk: topicOk,
    recipeFromJsonLd: recipeFromJsonLd,
    recipeFromText: recipeFromText,
    extractPdfText: extractPdfText,
    recipeMarkdown: recipeMarkdown,
    phoneDigits: phoneDigits,
    formatPhone: formatPhone,
    contactToRow: contactToRow,
    rowToContact: rowToContact
  };
})();


/* Request routing. Depends on PantryDash. Still no live Google calls. */

function pantryFail(message) {
  return { ok: false, error: message || "Try again." };
}

function pantryCheckCode(body, deps) {
  var cache = deps.cache;
  var device = PantryDash.deviceKey(body && body.device_id);
  if (cache.get("vol_lock_all") === "1") {
    return pantryFail("Too many tries. Please wait an hour.");
  }
  if (cache.get("vol_lock_" + device) === "1") {
    return pantryFail("Too many tries. Please wait 10 minutes.");
  }
  var stored = deps.readSetting("volunteer_code");
  if (!PantryDash.codesMatch(body.volunteer_code, stored)) {
    var fails = Number(cache.get("vol_fails_" + device) || "0") + 1;
    cache.put("vol_fails_" + device, String(fails), 600);
    if (PantryDash.lockState(fails, 5).locked) cache.put("vol_lock_" + device, "1", 600);
    var all = Number(cache.get("vol_fails_all") || "0") + 1;
    cache.put("vol_fails_all", String(all), 3600);
    if (PantryDash.lockState(all, 100).locked) cache.put("vol_lock_all", "1", 3600);
    return pantryFail("That code is not right.");
  }
  cache.put("vol_fails_" + device, "0", 60);
  return { ok: true };
}

function pantryPublicMeats(deps) {
  var parts = deps.nowParts();
  var schedule = deps.readSchedule ? deps.readSchedule() : null;
  var open = PantryDash.windowOpen(parts, deps.closeMinutes || 14 * 60, deps.closedDays || [], schedule);
  if (!open) {
    return { ok: true, windowOpen: false, items: [], message: "The list goes up at 11:50 on open days." };
  }
  var items = (deps.readToday() || []).map(function (row) {
    return { name: row.name, out: !!row.out };
  });
  return { ok: true, windowOpen: true, items: items, message: "While supplies last." };
}

function pantryHandle(body, deps) {
  var data = body || {};
  if (String(data.website || "").trim()) return { ok: true };
  if (data.action === "meats_public") return pantryPublicMeats(deps);
  if (data.action === "links_public") return pantryLinksPublic(deps);
  var gate = pantryCheckCode(data, deps);
  if (!gate.ok) return gate;
  if (data.action === "check") return { ok: true };
  if (data.action === "week_count") {
    return { ok: true, count: PantryDash.countRecentStamps(deps.signupStamps(), deps.todayYmd(), 7) };
  }
  if (data.action === "leaders") {
    return { ok: true, signupSheetUrl: deps.readSetting("signup_sheet_url") || "" };
  }
  if (data.action === "meats_state") {
    return {
      ok: true,
      saved: deps.readSaved(),
      today: deps.readToday(),
      docUrl: deps.readSetting("meats_doc_url") || ""
    };
  }
  if (data.action === "meats_suggest") {
    var idea = PantryDash.suggestMeat(data.meat, deps.readSaved());
    return { ok: true, suggestions: idea.suggestions, match: idea.match, needsConfirm: idea.needsConfirm };
  }
  if (data.action === "meats_add") {
    var name = PantryDash.titleCase(data.meat);
    if (!name) return pantryFail("Type a meat first.");
    var ideaAdd = PantryDash.suggestMeat(name, deps.readSaved());
    if (ideaAdd.needsConfirm && !data.confirm) {
      return { ok: false, needsConfirm: true, match: ideaAdd.match, error: "Did you mean " + ideaAdd.match + "?" };
    }
    var finalName = data.confirm ? PantryDash.titleCase(data.confirm) : (ideaAdd.match || name);
    deps.addSaved(PantryDash.sheetSafe(finalName));
    return { ok: true, name: finalName };
  }
  if (data.action === "meats_done") {
    var meats = [];
    String(data.meats || "").split("|").forEach(function (part) {
      var clean = PantryDash.titleCase(part);
      if (clean) meats.push(clean);
    });
    deps.writeToday(meats.map(function (item) { return PantryDash.sheetSafe(item); }));
    var season = PantryDash.seasonFor(deps.nowParts());
    var lines = PantryDash.docLines(deps.dateLabel(), meats);
    var docUrl = deps.writeDoc(lines, season);
    if (deps.readSetting("meats_email_enabled") === "yes") {
      deps.sendReadyEmail(deps.readSetting("meats_email") || "", docUrl);
    }
    return { ok: true, docUrl: docUrl, count: meats.length };
  }
  if (data.action === "meats_print") {
    var printParts = deps.nowParts();
    return {
      ok: true,
      season: PantryDash.seasonFor(printParts),
      dateLabel: deps.dateLabel(),
      items: (deps.readToday() || []).map(function (row) { return { name: row.name, out: !!row.out }; }),
      docUrl: deps.readSetting("meats_doc_url") || ""
    };
  }
  if (data.action === "meats_out") {
    deps.setOut(PantryDash.sheetSafe(PantryDash.titleCase(data.meat)), data.undo === "yes");
    return { ok: true, today: deps.readToday() };
  }
  if (data.action === "links_state") return { ok: true, links: deps.readLinks(), removed: deps.readRemoved() };
  if (data.action === "links_save") return pantrySaveLink(data, deps);
  if (data.action === "links_remove") return pantryMoveLink(data, deps, true);
  if (data.action === "links_undo") return pantryMoveLink(data, deps, false);
  if (data.action === "links_draft") return pantryDraftLink(data, deps);
  if (data.action === "recipe_link") return { ok: true, pendingUrl: deps.readSetting("pending_folder_url") || "" };
  if (data.action === "recipes_draft") return pantryDraftRecipe(data, deps);
  if (data.action === "recipes_save") return pantrySaveRecipe(data, deps);
  if (data.action === "recipes_pending") return { ok: true, recipes: deps.listPending() };
  if (data.action === "recipes_read") return pantryReadRecipe(data, deps);
  if (data.action === "recipes_edit") return pantryEditRecipe(data, deps);
  if (data.action === "recipes_approve") return pantryDecideRecipe(data, deps, "approve");
  if (data.action === "recipes_reject") return pantryDecideRecipe(data, deps, "reject");
  if (data.action === "recipes_undo") return pantryDecideRecipe(data, deps, "undo");
  if (data.action === "contacts_list") return { ok: true, contacts: deps.listContacts(), removed: deps.listRemovedContacts() };
  if (data.action === "contacts_save") return pantrySaveContact(data, deps);
  if (data.action === "contacts_remove") return pantryShiftContact(data, deps, true);
  if (data.action === "contacts_undo") return pantryShiftContact(data, deps, false);
  return pantryFail("Unknown request.");
}

function pantrySaveContact(data, deps) {
  var name = String(data.name || "").replace(/\s+/g, " ").trim();
  var location = String(data.location || "").replace(/\s+/g, " ").trim();
  var group = String(data.group || "") === "Volunteer" ? "Volunteer" : "Store";
  if (group === "Store" && !location) return pantryFail("Type the location first.");
  if (group === "Volunteer") location = "";
  if (!name && !location) return pantryFail("Type a name first.");
  var phone = PantryDash.phoneDigits(data.phone);
  var id = deps.writeContact({
    id: data.id || "",
    group: group,
    location: location,
    name: name,
    phone: phone,
    role: data.role || "",
    pickup: data.pickup || "",
    notes: data.notes || "",
    updated: deps.todayYmd()
  });
  if (!id) return pantryFail("Try again.");
  deps.logLink(data.id ? "edit contact" : "add contact", name || location);
  var result = { ok: true, id: id };
  if (phone.length !== 10) result.warning = "Please check the phone number";
  return result;
}

function pantryShiftContact(data, deps, remove) {
  var name = deps.moveContact(data.id, remove);
  if (!name) return pantryFail("That contact is not on the list.");
  deps.logLink(remove ? "remove contact" : "undo contact", name);
  return { ok: true, contacts: deps.listContacts(), removed: deps.listRemovedContacts() };
}

function pantryReadRecipe(data, deps) {
  var recipe = deps.readPending(data.id);
  if (!recipe) return pantryFail("That recipe is not waiting.");
  return { ok: true, id: recipe.id, title: recipe.title, markdown: recipe.markdown };
}

function pantryEditRecipe(data, deps) {
  var markdown = String(data.markdown || "").replace(/!\[[^\]]*\]\([^)]*\)/g, "");
  if (markdown.indexOf("# ") !== 0) return pantryFail("The recipe needs a title.");
  var title = deps.editPending(data.id, markdown);
  if (!title) return pantryFail("That recipe is not waiting.");
  return { ok: true, title: title };
}

function pantryDecideRecipe(data, deps, kind) {
  var title = "";
  if (kind === "approve") title = deps.publishRecipe(data.id);
  if (kind === "reject") title = deps.rejectRecipe(data.id);
  if (kind === "undo") title = deps.undoReject(data.id);
  if (!title) return pantryFail("That recipe is not waiting.");
  deps.logLink(kind + " recipe", title);
  return { ok: true, title: title };
}

function pantryRecipeLimit(deps) {
  var used = Number(deps.cache.get("recipe_fetch") || "0") + 1;
  deps.cache.put("recipe_fetch", String(used), 600);
  return used > 8;
}

function pantryDraftRecipe(data, deps) {
  if (pantryRecipeLimit(deps)) return pantryFail("Please wait a few minutes before another recipe.");
  var found = null;
  var source = "";
  if (data.url) {
    if (!/^https:\/\//i.test(data.url)) return pantryFail("Paste a full https link.");
    source = String(data.url);
    var page = deps.fetchPage(source) || {};
    var html = page.html || page.text || "";
    found = PantryDash.recipeFromJsonLd(html);
    if (!found) {
      var plain = PantryDash.recipeFromText(html);
      found = plain || deps.askRecipe(PantryDash.stripPage(html), source);
    }
  } else if (data.text) {
    found = PantryDash.recipeFromText(data.text) || deps.askRecipe(data.text, "");
  } else if (data.file && String(data.mime || "").indexOf("image/") === 0) {
    found = deps.askRecipeImage(data.file, data.mime);
  } else if (data.file && String(data.mime || "").indexOf("pdf") !== -1) {
    var pdfText = PantryDash.extractPdfText(deps.decodeFile(data.file));
    found = PantryDash.recipeFromText(pdfText) || deps.askRecipe(pdfText, "");
  } else if (data.file) {
    var docText = deps.textFromDoc(data.file);
    found = PantryDash.recipeFromText(docText) || deps.askRecipe(docText, "");
  } else {
    return pantryFail("Add a link, some text, or a file.");
  }
  if (!found || !found.title) return pantryFail("That did not look like a recipe.");
  found.sourceUrl = found.sourceUrl || source;
  return { ok: true, markdown: PantryDash.recipeMarkdown(found), title: found.title };
}

function pantrySaveRecipe(data, deps) {
  if (pantryRecipeLimit(deps)) return pantryFail("Please wait a few minutes before another recipe.");
  var markdown = String(data.markdown || "").replace(/!\[[^\]]*\]\([^)]*\)/g, "");
  if (markdown.indexOf("# ") !== 0) return pantryFail("The recipe needs a title.");
  var title = markdown.split("\n")[0].replace(/^#\s*/, "").slice(0, 80);
  var url = deps.savePending(markdown, title);
  return { ok: true, url: url || "" };
}

function pantryLinksPublic(deps) {
  var entries = deps.readLinks();
  if (!entries || !entries.length) return pantryFail("No links yet.");
  return { ok: true, sections: PantryDash.groupLinks(entries) };
}

function pantryLinkFromForm(data) {
  var phones = String(data.phones || "").split(",").map(function (item) { return item.trim(); }).filter(Boolean);
  var links = [];
  if (String(data.website || "").trim()) links.push({ label: data.link_label || "Website", href: String(data.website).trim() });
  var counties = String(data.counties || "all").split(/[\s,]+/).filter(Boolean);
  return {
    id: data.id || "",
    topic: PantryDash.topicOk(data.topic),
    topicTitle: "",
    name: PantryDash.sheetSafe(data.name || ""),
    text: PantryDash.sheetSafe(data.text || ""),
    counties: counties.length ? counties : ["all"],
    links: links,
    phones: phones,
    lines: String(data.lines || "").split(" ;; ").map(function (item) { return item.trim(); }).filter(Boolean),
    texts: []
  };
}

function pantrySaveLink(data, deps) {
  var entry = pantryLinkFromForm(data);
  var plainName = String(entry.name).replace(/^'/, "");
  if (!plainName) return pantryFail("Type a name first.");
  if (PantryDash.looksLikePantry(plainName + " " + entry.text + " " + data.website)) {
    return { ok: false, blocked: true, error: "This looks like another food pantry. We do not list those." };
  }
  deps.writeLink(entry);
  deps.logLink(data.confirm === "edit" || data.id ? "edit" : "add", plainName);
  return { ok: true };
}

function pantryMoveLink(data, deps, remove) {
  var name = deps.moveLink(data.id, remove);
  if (!name) return pantryFail("That link is not on the list.");
  deps.logLink(remove ? "remove" : "undo", name);
  return { ok: true, links: deps.readLinks(), removed: deps.readRemoved() };
}

function pantryDraftLink(data, deps) {
  var used = Number(deps.cache.get("link_fetch") || "0") + 1;
  deps.cache.put("link_fetch", String(used), 600);
  if (used > 10) return pantryFail("Please wait a few minutes before adding another link.");
  var url = String(data.url || "").trim();
  if (!/^https:\/\//i.test(url)) return pantryFail("Paste a full https link.");
  var page = deps.fetchPage(url);
  if (!page || !page.text) return pantryFail("That page did not open. You can type the listing yourself.");
  if (PantryDash.looksLikePantry(page.text)) {
    return { ok: false, blocked: true, error: "This looks like another food pantry. We do not list those." };
  }
  var draft = deps.askModel(page.text, url);
  if (!draft) return pantryFail("The helper could not read that page. You can type the listing yourself.");
  if (draft.blocked || PantryDash.looksLikePantry((draft.name || "") + " " + (draft.text || ""))) {
    return { ok: false, blocked: true, error: "This looks like another food pantry. We do not list those." };
  }
  return {
    ok: true,
    draft: {
      name: draft.name || "",
      text: draft.text || "",
      phones: draft.phones || "",
      website: draft.website || url,
      topic: PantryDash.topicOk(draft.topic),
      counties: draft.counties || "all"
    },
    note: "Filled in by AI. Please check it."
  };
}

var PANTRY_ART = {"easter":"iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAABC0lEQVR4nO2VQRLDMAgD8//xc/o/9+4JWMghslsOXILTaGWKrt77dXLJBRSAWkABqAUUgFpAAagFHAfQWvuMFelLATzBSF8KMHOS7aeNQsTFld9YEo6KQN1lbmF5hpEzWwAg4q2z2wBEb2scLW/EkN7dmcfdt0TdAXkGoe+nuG+N0UwQA5zufjRp0fUcAmDcR96fiUOqAH4WwNrtR/wH+rBFRmHW87QtxAJskQMsQGQkUpOYyQFEmDduETND88wARISlArBpvAUAcwtjFszyAD2zBIBCIFsmapDVhwFQiFn4WOsS6S8DeNcd2ThPJDENwH4oq17/YAEUwGYlF1AAagEFoBZQAGoBfw/wBYULNpLvHgkaAAAAAElFTkSuQmCC","halloween":"iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAAzUlEQVR4nO2YSw6AIAxEuX9YcxLvh3GPQfqbNs6CnbTvjcYU2pyzVV5wAAqgASiABqAAGiC9wBjjogAFKECBOIHe+7Vb6QROAK1lzOCj96oFLD8HTS04vLZmCnhNbVETD3hp/TTpS3ukSl/SJ1X6kl7p0j/tRwHtsPa2P0TgaW4xba5quAtYwb9JuAiU/gudpGIh8PVZt2Qi0j8WiHgLIcNc6WnUSyLsPOAhEX4is2oOPROvQEreSuwAS9wLIRccgAJoAAqgASiABvi9wA0tVZ6xi6gX/wAAAABJRU5ErkJggg==","thanksgiving":"iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAAtElEQVR4nO3VSwqAMBAEUe9/gJzE+8V9iJ8Zpm2DtRgQQakXQ9x679vKYw8A4A4A4A4A4A4A4A74PKC1tgMAAACAF6BEyMPH+TxgDB2vqyHyrXJ2rwoiC78CVEJk4U8AFRBZeASQfXfJFqoEZEYev+R/YHb2L/EfmK34GF39VeTb5Op+BUQWfgeYvesVQHTlMsdo5JlweAacXSTpFlICIgMAAAAAAAAAcI49AIA7AIA74PeAA3PmtG72BzRTAAAAAElFTkSuQmCC","winter":"iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAABEUlEQVR4nO2VXQ6EIAyEvf8BOMnej33axDTlp0zpiNsHohQc5xtAr1rrdXKjG0gAtoEEYBtIALYBOkAp5ZMACfBmgJFBdDwEoGdiNEYHmDHJSn8aoGfGWqcCaKZatV0AUhd62FJ7BIAmMOp7m3cBuIvI+8j0lwA00xHpuwLcxeQ1cvvAALJFpv/ru6QS8c1vnbWpZL0bsn2kxhEr0DJ/FMCWQ6xdI80vA8g92Vpeq8GVswSl37v3TL83BzI/09+1dZYANEGtj0JYPg5Q+pbaSkiuAC0xa91i3g2gJ9arWyDk/NlnofSRMeSdJoCREDqOrt5SOl4pe2gmAOPv+3gAy3zXpWc0uoEEYBtIALaBvwf4Aq7hhHGERHgBAAAAAElFTkSuQmCC","spring":"iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAA00lEQVR4nO2VQRKAIAwD+f/wHP+H945Aa8AA5sCportphVRKSTsvOoAE2AASYANIgA0gATaABNgAywjknC+7InWqQAvYU6cK9CDQ+lSBXoqecUE78Un6M7sggW0FPMeit4b8BxC4Tbl2XCL7pwhEgRDhoQKthEbdxNEuQOlHn0P3S+AIga3/gad0tjqFvMCo8FSByEgseRNH2m1TfvseCRwt0Pq4Z76R+YcFRqSLwA8RqKVoj8pWnS5gxwW5iWkCrEUHkAAbQAJsAAmwASTABvi9wA1eJGHBdKig8AAAAABJRU5ErkJggg==","summer":"iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAA9UlEQVR4nO2YQQ7EIAhFe/+49iS9n7OapGmqgoDwWxZulJT/kKJytNYO5OEuIAG8BSSAt4DwALXWMwESQCBOy8ZsB2bOpetbAEYiZmvuABSRVtFXBeiJGc2HAZgJtYo+GYDq7MmOOrfqVyVNtAE46cVOE0nVma1Tvi8C4ESolHLeh1bUxQAjpz3BvXlpNRIB3NOCEumrTagy+henabcVgBL9FdutAJb2bIBrSZsNCQDXz3d2YAUA+h/gRDVcFYI9B2BPYti7EPRtFPo98IoX2aqzEG9iinjorgR0Xwi+MwfdG31Fd9pSXAIkwIbhLiABvAV8HuAHZ2WB+zGWdpQAAAAASUVORK5CYII="};

/* Google Apps Script entry points. Paste Code.gs over the live script.
   Redeploy the SAME deployment as a new version. */

function pantryDeps() {
  var cache = CacheService.getScriptCache();
  return {
    cache: {
      get: function (key) { return cache.get(key); },
      put: function (key, value, seconds) { cache.put(key, value, seconds); }
    },
    closeMinutes: 14 * 60,
    closedDays: [],
    nowParts: pantryNowParts,
    todayYmd: function () {
      return Utilities.formatDate(new Date(), "America/New_York", "yyyy-MM-dd");
    },
    dateLabel: function () {
      return PantryDash.meatDateLabel(pantryNowParts());
    },
    readSetting: pantryReadSetting,
    readSaved: pantryReadSaved,
    addSaved: pantryAddSaved,
    readToday: pantryReadToday,
    writeToday: pantryWriteToday,
    setOut: pantrySetOut,
    signupStamps: pantrySignupStamps,
    readSchedule: pantryReadSchedule,
    writeDoc: pantryWriteDoc,
    sendReadyEmail: pantrySendReadyEmail,
    readLinks: pantryReadLinks,
    readRemoved: pantryReadRemoved,
    writeLink: pantryWriteLink,
    moveLink: pantryShiftLink,
    listPending: pantryListPending,
    readPending: pantryReadPending,
    editPending: pantryEditPending,
    publishRecipe: pantryPublishRecipe,
    rejectRecipe: pantryRejectRecipe,
    undoReject: pantryUndoReject,
    listContacts: pantryListContacts,
    listRemovedContacts: pantryListRemovedContacts,
    writeContact: pantryWriteContact,
    moveContact: pantryMoveContact,
    logLink: pantryLogLink,
    fetchPage: pantryFetchPage,
    askModel: pantryAskModel,
    askRecipe: pantryAskRecipe,
    askRecipeImage: pantryAskRecipeImage,
    decodeFile: pantryDecodeFile,
    textFromDoc: pantryTextFromDoc,
    savePending: pantrySavePending
  };
}

function pantryNowParts() {
  var now = new Date();
  var text = Utilities.formatDate(now, "America/New_York", "yyyy-MM-dd-HH-mm-u");
  var bits = text.split("-");
  return {
    year: Number(bits[0]),
    month: Number(bits[1]),
    day: Number(bits[2]),
    hour: Number(bits[3]),
    minute: Number(bits[4]),
    weekday: Number(bits[5]) % 7
  };
}

function pantrySettingsSheet() {
  var id = PropertiesService.getScriptProperties().getProperty("SETTINGS_SHEET_ID");
  return SpreadsheetApp.openById(id).getSheetByName("Settings");
}

function pantryReadSetting(key) {
  var cache = CacheService.getScriptCache();
  var cached = cache.get("set_" + key);
  if (cached !== null && cached !== undefined && cached !== "") return cached === "-" ? "" : cached;
  var sheet = pantrySettingsSheet();
  var values = sheet.getDataRange().getValues();
  var found = "";
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim() === key) found = String(values[i][1] || "");
  }
  cache.put("set_" + key, found || "-", 60);
  return found;
}

function pantryMeatsBook() {
  var id = PropertiesService.getScriptProperties().getProperty("MEATS_SHEET_ID");
  return SpreadsheetApp.openById(id);
}

function pantryReadSaved() {
  var rows = pantryMeatsBook().getSheetByName("Saved meats").getDataRange().getValues();
  var names = [];
  for (var i = 1; i < rows.length; i++) if (rows[i][0]) names.push(String(rows[i][0]));
  if (!names.length) return PantryDash.SEED_MEATS.slice();
  return names;
}

function pantryAddSaved(name) {
  var sheet = pantryMeatsBook().getSheetByName("Saved meats");
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).toLowerCase() === String(name).toLowerCase()) return;
  }
  sheet.appendRow([name]);
}

function pantryReadToday() {
  var rows = pantryMeatsBook().getSheetByName("Today").getDataRange().getValues();
  var items = [];
  for (var i = 1; i < rows.length; i++) {
    if (!rows[i][0]) continue;
    items.push({ name: String(rows[i][0]), out: String(rows[i][1]).toLowerCase() === "yes" });
  }
  return items;
}

function pantryWriteToday(names) {
  var book = pantryMeatsBook();
  var sheet = book.getSheetByName("Today");
  sheet.clear();
  sheet.appendRow(["name", "out"]);
  var history = book.getSheetByName("History");
  var dateLabel = Utilities.formatDate(new Date(), "America/New_York", "yyyy-MM-dd");
  names.forEach(function (name) {
    sheet.appendRow([name, "no"]);
    history.appendRow([dateLabel, name, "no"]);
  });
}

function pantrySetOut(name, undo) {
  var sheet = pantryMeatsBook().getSheetByName("Today");
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).toLowerCase() === String(name).replace(/^'/, "").toLowerCase()) {
      sheet.getRange(i + 1, 2).setValue(undo ? "no" : "yes");
    }
  }
}

function pantrySignupStamps() {
  var book = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty("SETTINGS_SHEET_ID"));
  var sheet = book.getSheetByName("Sign-up log");
  if (!sheet) return [];
  var rows = sheet.getDataRange().getValues();
  var stamps = [];
  for (var i = 1; i < rows.length; i++) if (rows[i][0]) stamps.push(String(rows[i][0]));
  return stamps;
}

function pantryReadSchedule() {
  try {
    if (typeof doGet !== "function") return null;
    var output = doGet({ parameter: { schedule: "next" } });
    var text = output && output.getContent ? output.getContent() : "";
    var data = JSON.parse(text);
    if (data && Array.isArray(data.days) && data.days.length) return data.days;
  } catch (error) { /* Thursday rule */ }
  return null;
}

function pantryLogSignup() {
  try {
    var id = PropertiesService.getScriptProperties().getProperty("SETTINGS_SHEET_ID");
    if (!id) return;
    var book = SpreadsheetApp.openById(id);
    var sheet = book.getSheetByName("Sign-up log");
    if (!sheet) {
      sheet = book.insertSheet("Sign-up log");
      sheet.appendRow(["time"]);
    }
    sheet.appendRow([Utilities.formatDate(new Date(), "America/New_York", "yyyy-MM-dd HH:mm")]);
  } catch (error) { /* a missed log must not stop the sign-up */ }
}

function pantryIsSignup(params) {
  if (!params || params.action) return false;
  if (String(params.website || "").trim()) return false;
  return String(params.form_version || "") === "2" || !!params.first_name;
}

function pantrySignupOk(params) {
  if (!pantryIsSignup(params)) return false;
  return PantryDash.signupAccepts(params);
}

function pantrySignupBook() {
  var url = pantryReadSetting("signup_sheet_url");
  var match = String(url || "").match(/\/d\/([A-Za-z0-9_-]+)/);
  if (!match) return null;
  return SpreadsheetApp.openById(match[1]);
}

function pantryWriteSignupRow(params) {
  var book = pantrySignupBook();
  if (!book) return;
  var sheet = book.getSheetByName("Sign-ups");
  if (!sheet) {
    sheet = book.insertSheet("Sign-ups");
  }
  var rows = sheet.getDataRange().getValues();
  var header = rows.length && String(rows[0][0] || "").trim() ? rows[0] : null;
  var cols = PantryDash.signupColumns();
  if (!header) {
    header = cols;
    if (rows.length === 1 && !String(rows[0][0] || "").trim()) {
      sheet.getRange(1, 1, 1, cols.length).setValues([cols]);
    } else {
      sheet.appendRow(cols);
    }
  }
  var values = PantryDash.signupValues(params, Utilities.formatDate(new Date(), "America/New_York", "yyyy-MM-dd HH:mm"));
  var byName = {};
  for (var i = 0; i < cols.length; i++) byName[cols[i]] = PantryDash.sheetSafe(values[i] || "");
  var row = [];
  for (var c = 0; c < header.length; c++) row.push(byName[String(header[c])] || "");
  sheet.appendRow(row);
}

function pantryRecordSignup(params) {
  if (!pantrySignupOk(params)) return false;
  pantryLogSignup();
  try { pantryWriteSignupRow(params); } catch (error) { /* the time log still counts */ }
  return true;
}

function pantryArtBlob(season) {
  var data = PANTRY_ART[season] || PANTRY_ART.spring;
  return Utilities.newBlob(Utilities.base64Decode(data), "image/png", "corner.png");
}

function pantryPlaceCorner(cell, season, alignRight) {
  var image = cell.appendImage(pantryArtBlob(season));
  image.setWidth(64);
  image.setHeight(64);
  if (!alignRight || !image.getParent) return;
  try {
    var parent = image.getParent();
    if (parent && parent.setAlignment && DocumentApp.HorizontalAlignment) {
      parent.setAlignment(DocumentApp.HorizontalAlignment.RIGHT);
    }
  } catch (error) { /* the corner still shows */ }
}

function pantryCornerRow(section, season) {
  var table = section.appendTable([["", ""]]);
  table.setBorderWidth(0);
  pantryPlaceCorner(table.getCell(0, 0), season, false);
  pantryPlaceCorner(table.getCell(0, 1), season, true);
}

function pantryFillDoc(doc, lines, season) {
  var body = doc.getBody();
  body.clear();
  try {
    body.setPageWidth(612);
    body.setPageHeight(792);
    body.setMarginTop(36);
    body.setMarginBottom(36);
    body.setMarginLeft(48);
    body.setMarginRight(48);
  } catch (error) { /* older docs keep their page setup */ }
  var frame = body.appendTable([[""]]);
  frame.setBorderWidth(6);
  if (frame.setBorderColor) frame.setBorderColor("#444444");
  var cell = frame.getCell(0, 0);
  lines.forEach(function (line, index) {
    var paragraph = null;
    if (index === 0 && cell.getChild) {
      try { paragraph = cell.getChild(0); } catch (error) { paragraph = null; }
    }
    if (paragraph && paragraph.setText) paragraph.setText(line);
    else paragraph = cell.appendParagraph ? cell.appendParagraph(line) : body.appendParagraph(line);
    if (index === 0 && paragraph && paragraph.setHeading) paragraph.setHeading(DocumentApp.ParagraphHeading.HEADING1);
  });
  var header = doc.getHeader();
  if (!header) header = doc.addHeader();
  else if (header.clear) header.clear();
  pantryCornerRow(header, season);
  var footer = doc.getFooter ? doc.getFooter() : null;
  if (!footer && doc.addFooter) footer = doc.addFooter();
  if (footer) {
    if (footer.clear) footer.clear();
    pantryCornerRow(footer, season);
  }
  doc.saveAndClose();
}

function pantryWriteDoc(lines, season) {
  var today = Utilities.formatDate(new Date(), "America/New_York", "yyyy-MM-dd");
  var title = PantryDash.meatDocTitle(pantryNowParts());
  var savedUrl = pantryReadSetting("meats_doc_url");
  var savedDay = pantryReadSetting("meats_doc_date");
  var doc = null;
  if (savedUrl && savedDay === today) {
    var match = String(savedUrl).match(/\/d\/([A-Za-z0-9_-]+)/);
    if (match) {
      try { doc = DocumentApp.openById(match[1]); } catch (error) { doc = null; }
    }
  }
  if (!doc) doc = DocumentApp.create(title);
  pantryFillDoc(doc, lines, season);
  var folderId = PropertiesService.getScriptProperties().getProperty("MEATS_FOLDER_ID");
  var file = DriveApp.getFileById(doc.getId());
  if (file && file.setName) file.setName(title);
  if (folderId && file) file.moveTo(DriveApp.getFolderById(folderId));
  var url = doc.getUrl();
  pantryWriteSetting("meats_doc_url", url);
  pantryWriteSetting("meats_doc_date", today);
  return url;
}

function pantryWriteSetting(key, value) {
  var sheet = pantrySettingsSheet();
  var values = sheet.getDataRange().getValues();
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim() === key) {
      sheet.getRange(i + 1, 2).setValue(value);
      CacheService.getScriptCache().put("set_" + key, value || "-", 60);
      return;
    }
  }
  sheet.appendRow([key, value]);
  CacheService.getScriptCache().put("set_" + key, value || "-", 60);
}

function pantryDashAction(params) {
  var known = {
    check: 1,
    meats_state: 1,
    meats_add: 1,
    meats_done: 1,
    meats_out: 1,
    meats_suggest: 1,
    meats_public: 1,
    week_count: 1,
    leaders: 1,
    links_state: 1,
    links_save: 1,
    links_remove: 1,
    links_undo: 1,
    links_draft: 1,
    recipe_link: 1,
    recipes_draft: 1,
    recipes_save: 1,
    recipes_pending: 1,
    recipes_read: 1,
    recipes_edit: 1,
    recipes_approve: 1,
    recipes_reject: 1,
    recipes_undo: 1,
    meats_print: 1,
    contacts_list: 1,
    contacts_save: 1,
    contacts_remove: 1,
    contacts_undo: 1
  };
  return params && known[params.action] === 1;
}

function pantryHookGet(e) {
  var params = (e && e.parameter) || {};
  if (params.action === "links_public") {
    return ContentService.createTextOutput(JSON.stringify(pantryLinksPublic(pantryDeps())))
      .setMimeType(ContentService.MimeType.JSON);
  }
  if (params.action !== "meats_public") return null;
  return ContentService.createTextOutput(JSON.stringify(pantryPublicMeats(pantryDeps())))
    .setMimeType(ContentService.MimeType.JSON);
}

function pantryHookPost(e) {
  var params = (e && e.parameter) || {};
  if (pantryDashAction(params)) {
    return ContentService.createTextOutput(JSON.stringify(pantryHandle(params, pantryDeps())))
      .setMimeType(ContentService.MimeType.JSON);
  }
  return null;
}

function pantrySendReadyEmail(address, docUrl) {
  if (!address) return;
  MailApp.sendEmail(address, "Meats are ready", "The meats list is ready to print.\n" + docUrl);
}

function pantryHelpBook() {
  var id = PropertiesService.getScriptProperties().getProperty("HELP_SHEET_ID");
  return SpreadsheetApp.openById(id);
}

function pantryLinkRows(tab) {
  var rows = pantryHelpBook().getSheetByName(tab).getDataRange().getValues();
  var entries = [];
  for (var i = 1; i < rows.length; i++) {
    if (!rows[i][0] && !rows[i][3]) continue;
    entries.push(PantryDash.rowToEntry(rows[i]));
  }
  return entries;
}

function pantryReadLinks() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get("links_rows");
  if (hit) {
    try { return JSON.parse(hit); } catch (error) { /* read the sheet */ }
  }
  var entries = pantryLinkRows("Links");
  try { cache.put("links_rows", JSON.stringify(entries), 3600); } catch (error) { /* sheet is the source */ }
  return entries;
}

function pantryReadRemoved() {
  return pantryLinkRows("Removed");
}

function pantryWriteLink(entry) {
  var sheet = pantryHelpBook().getSheetByName("Links");
  var rows = sheet.getDataRange().getValues();
  var row = PantryDash.entryToRow(entry);
  if (!row[0]) row[0] = "help-" + new Date().getTime();
  var topics = PantryDash.HELP_TOPICS;
  for (var t = 0; t < topics.length; t++) {
    if (topics[t][0] === row[1]) row[2] = topics[t][1];
  }
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(row[0])) {
      sheet.getRange(i + 1, 1, 1, row.length).setValues([row]);
      CacheService.getScriptCache().remove("links_rows");
      return;
    }
  }
  sheet.appendRow(row);
  CacheService.getScriptCache().remove("links_rows");
}

function pantryShiftLink(id, remove) {
  var fromName = remove ? "Links" : "Removed";
  var toName = remove ? "Removed" : "Links";
  var book = pantryHelpBook();
  var from = book.getSheetByName(fromName);
  var rows = from.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) !== String(id)) continue;
    book.getSheetByName(toName).appendRow(rows[i]);
    from.deleteRow(i + 1);
    CacheService.getScriptCache().remove("links_rows");
    return String(rows[i][3]).replace(/^'/, "");
  }
  return "";
}

function pantryLogLink(action, name) {
  var when = Utilities.formatDate(new Date(), "America/New_York", "yyyy-MM-dd HH:mm");
  var safe = PantryDash.sheetSafe(String(name || "").replace(/^'/, ""));
  pantryHelpBook().getSheetByName("Change log").appendRow([when, action, safe]);
}

function pantryFetchPage(url) {
  var response = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
  if (response.getResponseCode() >= 400) return { text: "", html: "" };
  var raw = response.getContentText().slice(0, 200000);
  return { html: raw, text: PantryDash.stripPage(raw) };
}

function pantryAskModel(text, url) {
  var provider = pantryReadSetting("ai_provider") || "gemini";
  if (provider !== "gemini") return null;
  var key = PropertiesService.getScriptProperties().getProperty("GEMINI_API_KEY");
  if (!key) return null;
  var model = PropertiesService.getScriptProperties().getProperty("GEMINI_MODEL") || "gemini-2.5-flash";
  var prompt = "Return JSON only. Never name another food pantry or food bank. If the page is a food pantry or food bank distribution site, return {\"blocked\":true}. Otherwise return name, text (one or two 6th-grade sentences), phones, website, topic (food, bills, housing, health, jobs, family, seniors, veterans, legal, crisis, pets, or other), and counties (all, or whitley knox laurel). URL: " + url + "\n" + String(text).slice(0, 8000);
  var endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + key;
  var response = UrlFetchApp.fetch(endpoint, {
    method: "post",
    contentType: "application/json",
    muteHttpExceptions: true,
    payload: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
  });
  if (response.getResponseCode() >= 400) return null;
  var body = JSON.parse(response.getContentText());
  var raw = body.candidates && body.candidates[0] && body.candidates[0].content.parts[0].text || "";
  var start = raw.indexOf("{");
  var end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) return null;
  return JSON.parse(raw.slice(start, end + 1));
}

function pantryDecodeFile(base64) {
  return Utilities.newBlob(Utilities.base64Decode(base64)).getDataAsString();
}

function pantryTextFromDoc(base64) {
  try {
    var files = Utilities.unzip(Utilities.newBlob(Utilities.base64Decode(base64), "application/zip", "recipe.zip"));
    for (var i = 0; i < files.length; i++) {
      if (String(files[i].getName()).indexOf("document.xml") !== -1) return PantryDash.stripPage(files[i].getDataAsString());
    }
  } catch (error) { /* not a doc */ }
  return "";
}

function pantryModelJson(prompt, extra) {
  var provider = pantryReadSetting("ai_provider") || "gemini";
  if (provider !== "gemini") return null;
  var key = PropertiesService.getScriptProperties().getProperty("GEMINI_API_KEY");
  if (!key) return null;
  var model = PropertiesService.getScriptProperties().getProperty("GEMINI_MODEL") || "gemini-2.5-flash";
  var parts = [{ text: prompt }];
  if (extra) parts.push(extra);
  var endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + key;
  var response = UrlFetchApp.fetch(endpoint, {
    method: "post",
    contentType: "application/json",
    muteHttpExceptions: true,
    payload: JSON.stringify({ contents: [{ parts: parts }] })
  });
  if (response.getResponseCode() >= 400) return null;
  var body = JSON.parse(response.getContentText());
  var raw = body.candidates && body.candidates[0] && body.candidates[0].content.parts[0].text || "";
  var start = raw.indexOf("{");
  var end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) return null;
  return JSON.parse(raw.slice(start, end + 1));
}

function pantryAskRecipe(text) {
  var draft = pantryModelJson("Return JSON only with title, summary, servings, ingredients (array), and steps (array). Use plain words and pantry swaps. Do not include a photo. Text:\n" + String(text || "").slice(0, 8000));
  if (!draft || !draft.title) return null;
  return draft;
}

function pantryAskRecipeImage(base64, mime) {
  var draft = pantryModelJson("Read this recipe photo. Return JSON only with title, summary, servings, ingredients (array), and steps (array). Plain words. No photo.", {
    inline_data: { mime_type: mime || "image/jpeg", data: base64 }
  });
  if (!draft || !draft.title) return null;
  return draft;
}

function pantrySavePending(markdown, title) {
  var folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty("PENDING_FOLDER_ID"));
  var safe = String(title || "Recipe").replace(/[\\\/:*?"<>|]/g, "").slice(0, 80) || "Recipe";
  var file = folder.createFile(safe + ".md", markdown, MimeType.PLAIN_TEXT);
  return file.getUrl();
}

function pantryPendingFolder() {
  return DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty("PENDING_FOLDER_ID"));
}

function pantryRejectedFolder() {
  var pending = pantryPendingFolder();
  var found = pending.getFoldersByName("Rejected");
  if (found.hasNext()) return found.next();
  return pending.createFolder("Rejected");
}

function pantryRecipeTitle(file) {
  return String(file.getName() || "Recipe").replace(/\.(md|markdown|txt)$/i, "");
}

function pantryListPending() {
  var files = pantryPendingFolder().getFiles();
  var list = [];
  while (files.hasNext()) {
    var file = files.next();
    if (!/\.(md|markdown|txt)$/i.test(file.getName())) continue;
    list.push({ id: file.getId(), title: pantryRecipeTitle(file) });
  }
  return list;
}

function pantryReadPending(id) {
  var file = DriveApp.getFileById(id);
  if (!file) return null;
  return { id: file.getId(), title: pantryRecipeTitle(file), markdown: file.getBlob().getDataAsString() };
}

function pantryEditPending(id, markdown) {
  var file = DriveApp.getFileById(id);
  if (!file) return "";
  file.setContent(markdown);
  var title = markdown.split("\n")[0].replace(/^#\s*/, "").slice(0, 80) || pantryRecipeTitle(file);
  file.setName(title.replace(/[\\\/:*?"<>|]/g, "") + ".md");
  return title;
}

function pantryPublishRecipe(id) {
  var folderId = PropertiesService.getScriptProperties().getProperty("RECIPES_FOLDER_ID");
  if (!folderId) return "";
  var file = DriveApp.getFileById(id);
  if (!file) return "";
  file.moveTo(DriveApp.getFolderById(folderId));
  try { if (typeof clearRecipeCache === "function") clearRecipeCache(); } catch (error) { /* the site refreshes within an hour */ }
  return pantryRecipeTitle(file);
}

function pantryRejectRecipe(id) {
  var file = DriveApp.getFileById(id);
  if (!file) return "";
  file.moveTo(pantryRejectedFolder());
  return pantryRecipeTitle(file);
}

function pantryContactBook() {
  return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty("SETTINGS_SHEET_ID"));
}

function pantryContactSheet(tab) {
  var book = pantryContactBook();
  var sheet = book.getSheetByName(tab);
  if (sheet) return sheet;
  sheet = book.insertSheet(tab);
  sheet.appendRow(["id", "group", "location", "name", "phone", "store_or_role", "pickup_day", "notes", "updated"]);
  return sheet;
}

function pantryReadContactTab(tab) {
  var rows = pantryContactSheet(tab).getDataRange().getValues();
  var list = [];
  for (var i = 1; i < rows.length; i++) {
    if (!rows[i][0] && !rows[i][2] && !rows[i][3]) continue;
    list.push(PantryDash.rowToContact(rows[i]));
  }
  list.sort(function (a, b) {
    var left = a.group === "Volunteer" ? a.name : a.location;
    var right = b.group === "Volunteer" ? b.name : b.location;
    return String(left || a.name).toLowerCase() < String(right || b.name).toLowerCase() ? -1 : 1;
  });
  return list;
}

function pantryListContacts() {
  return pantryReadContactTab("Contacts");
}

function pantryListRemovedContacts() {
  return pantryReadContactTab("Removed contacts");
}

function pantryWriteContact(contact) {
  var sheet = pantryContactSheet("Contacts");
  var row = PantryDash.contactToRow(contact);
  if (!row[0]) row[0] = "contact-" + new Date().getTime();
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(row[0])) {
      sheet.getRange(i + 1, 1, 1, row.length).setValues([row]);
      return String(row[0]);
    }
  }
  sheet.appendRow(row);
  return String(row[0]);
}

function pantryMoveContact(id, remove) {
  var fromName = remove ? "Contacts" : "Removed contacts";
  var toName = remove ? "Removed contacts" : "Contacts";
  var from = pantryContactSheet(fromName);
  var rows = from.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) !== String(id)) continue;
    pantryContactSheet(toName).appendRow(rows[i]);
    from.deleteRow(i + 1);
    return String(rows[i][3] || rows[i][2] || "").replace(/^'/, "");
  }
  return "";
}

function pantryUndoReject(id) {
  var file = DriveApp.getFileById(id);
  if (!file) return "";
  file.moveTo(pantryPendingFolder());
  return pantryRecipeTitle(file);
}

