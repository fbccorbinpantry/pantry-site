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

var PANTRY_FRAME = {"winter":{"corner":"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","edgeH":"iVBORw0KGgoAAAANSUhEUgAAAoAAAAB4CAYAAABik0N+AAAFJUlEQVR4nO3d4W4yZRRG0d4T939t+EslfAXegWGPzlkreRK1pR13DklrNP78AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADA/83VzMzMzEbt8AcwMzMzs3aHP4CZmZmZtTv8AczMzMys3eEPYGZmZmbtDn8AMzMzM2t3+AOYmZmZWbvDH8DMzMzM2h3+AGZmZmbW7vAHMDMzM7N2hz+AmZmZmbU7/AHMzMzMrN3hD2BmZmZm7Q5/ADMzMzNrBwAAAAAAAAAAAAAAAAAAAAAAAABULpfL1czMzMzmzA+AZmZmZsPmB0AzMzOzYfMDoJmZmdmw+QHQzMzMbNj8AGhmZmY2bEf/R8gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACciv9PXkPnhs4NnRs6N3RmnOvN+B6dGzo3dG7o3NCZkRx+Q+eGzg2dGzo3dGaM20O/P3xvgv3o3NC5oXND54bOjHRdGJ/TuaFzQ+eGzg2dGcvRN3Ru6NzQuaFzQ2fGcvQNnRs6N3Ru6NzQmZEcfkPnhs4NnRs6N3TmNFaO9/bI749+9Q0w/U2ic0Pnhs4NnRs6M87qbzDP/r2Hra+fSOeGzg2dGzo3dGaMdw732es+ee2Z6dzQuaFzQ+eGzoyzcryPjnLL4T/6mlOOX+eGzg2dGzo3dGasV0f47CBXD/e3rzft6HVu6NzQuaFzQ2fGenaMq0e95c0x9eh1bujc0Lmhc0Nnxlk9zG8f/tmPX+eGzg2dGzo3dGakLYf523Gufmz64evc0Lmhc0Pnhs6M9M7RPvq8d17/7BnOROeGzg2dGzo3dIYXB/vbAT/785XXT6VzQ+eGzg2dGzoz0pbD/XST6dzQuaFzQ+eGznDHcTd0bujc0Lmhc0NnRnPwDZ0bOjd0bujc0JmRHH5D54bODZ0bOjd0ZhT/6Luhc0Pnhs4NnRs6c1qPjvedo3/1+sl0bujc0Lmhc0NnRvrkoN95/VQ6N3Ru6NzQuaEzo60e7au/5uCf07mhc0Pnhs4NnTm1Lb+p/Ha0qx9752ufic4NnRs6N3Ru6MxInx7mlo9PPnydGzo3dG7o3NCZsf4Lhz+Bzg2dGzo3dG7ozDivjnHrUT/7vJXvd1Y6N3Ru6NzQuaEz46wc4d6Hv/p9z0Tnhs4NnRs6N3RmrHcP8JPjnXj0Ojd0bujc0LmhM+OtHuGzo9/6+ol0bujc0Lmhc0Nnxnp5jJfL5fpqe3yfk9O5oXND54bODZ3hZ/HQd3gjjKdzQ+eGzg2dGzozzh5H7/hf07mhc0Pnhs4NnRlnz6N3/I/p3NC5oXND54bOjPONo3f8f9K5oXND54bODZ0Zy9E3dG7o3NC5oXNDZ0Zy+A2dGzo3dG7o3NCZcb5x9I7/Tzo3dG7o3NC5oTOjfPPgvQH+pXND54bODZ0bOjPOm8f7zxz/Gp0bOjd0bujc0JlxPj16x79G54bODZ0bOjd0ZqQ9jv7d4z/6772kc0Pnhs4NnRs6M87WQ9378Kccv84NnRs6N3Ru6Mw4exz6qzl+nSs6N3Ru6NzQmZG+ffRbjv/oFt+kc0Pnhs4NnRs6M84Ov/X87f6P/fZzQ+eGzg2dGzo3dGakHQ//lsO/o3ND54bODZ0bOjPSxmNcOfqfR587+fB1bujc0Lmhc0NnRjriCCcevs4NnRs6N3Ru6MxIRx7fpMPXuaFzQ+eGzg2dAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACp/AckN6lFnLtyNAAAAAElFTkSuQmCC","edgeV":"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"},"spring":{"corner":"iVBORw0KGgoAAAANSUhEUgAAANwAAADcCAYAAAAbWs+BAAADXklEQVR4nO3TS44cBwxEQd1p7n82CfDCCwmyNfZ0PTYZAeS6Psz89g0AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAJT4+Pr5/JlueDY/6bNm/agDVcyHxFYX/LwOonguJVxT+T8tfPhse9+rC/1Pxy2fD454q/M/lr54LmaL05eCMjkxV+Amp/z3H1IWfkPoGHFKXfULqG3BEXfRJqW/BAXXJJ6W+BcvVBZ+Y+iYsVpd7YuqbsFhd7ompb8JSdbEnp74NC9Wlnpz6NixUl3py6tuwUF3qyalvw0J1qSenvg0L1aWenPo2LFSXenLq27BQXerJqW/DQnWpJ6e+DQvVpZ6c+jYsVRd7YuqbsFhd7ompb8IidZnfMfXNeEN1aTekviFvoi7qptS3ZLC6nJtT35Zh6kJeSH1jhqiLeCn1rYnVBfxkWX+b+t2Mjn9VF+//juydx1ffnkBduleM7V1GV9+eh9WFe9XQ3ml4dQd4UF22J8Y2fXR1B3hIXTSDM7pT6pI9Obbpo6u7wIvVBSvGZnRk6nIZnMGdUpfL4AzulLpc1dgmj67uBC9Ul8vgDO6UulwGZ3Cn1OUyOIM7pS6XwRncKXW5DM7gTqnLZXAGd0pdrnJ09Tca3EF1uQzO4E6py2VwBndOXbBidPW3GdthdcmeHl39TQbH2NFdGlzdAR5Ul+2p0dXfYnD8rS7cK4dXv7ux8Yu6dK8aXf3OBsdv1cX7qvHV72Zs/LG6gJdS35oh6iJeSH1jhqkLuTn1bRmsLuem1LfkTdRF3ZD6hryhurTvmPpmLFKXeWLqm7BYXe6JqW/CUnWxJ6e+DQvVpZ6c+jYsVJd6curbsFBd6smpb8NCdaknp74NC9Wlnpz6NixUl3py6tuwUF3qyalvw0J1qSenvg0L1aWenPo2LFUXe2Lqm7BYXe6JqW/CYnW5J6a+CcvVBZ+U+hYcUJd8UupbcERd9Ampb8AhddknpL4Bx9SFNzbOKQtvbJx0aXD1v4a/lIU3Nk4qC29snFUV3tA4rSq8oXFaWXZDAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABgpR9JoLvGzNTYiAAAAABJRU5ErkJggg==","edgeH":"iVBORw0KGgoAAAANSUhEUgAAAoAAAAB4CAYAAABik0N+AAADeUlEQVR4nO3bQW5TURBFwezp739tzgiIgkNsf/s00FXSmUXR81VHMgPe3gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4F9zkSRJ0qrGHyBJkqS28QdIkiSpbfwBkiRJaht/gCRJktrGHyBJkqS28QdIkiSpbfwBkiRJaht/gCRJktrGHyBJkqS28QdIkiSpbfwBkiRJaht/gCRJktrGHyBJkqQ2AAAAAAAAAAAAAAAAAAAAAAAAAKByHMdFkiRJe/IFUJIkaVm+AEqSJC3LF0BJkqRl+QIoSZK0LF8AJUmSljX9n5ABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAdjqO4/KjZ/wc19m5YeeGnRt2btiZVT4e8uce+Tmus3PDzg07N+zcsDPr/OmYPx71rT/HdXZu2Llh54adG3ZmnVuO+d6mP9PfyM4NOzfs3LBzw86s84qjd/y/s3PDzg07N+zcsDMrOfyGnRt2bti5YeeGnVnJ4Tfs3LBzw84NOzfszEoOv2Hnhp0bdm7YuWFnVnL4DTs37Nywc8PODTuzziuP3vH/YueGnRt2bti5YWdWKQ7eH4CdK3Zu2Llh54adWefE4f7M8X/Pzg07N+zcsHPDzqx05uA/5/C/ZueGnRt2bti5YWfWufdQn334W47fzg07N+zcsHPDzqz0zKP3r5+v2blh54adG3Zu2JmVHH7Dzg07N+zcsHPDzqzk8Bt2bti5YeeGnRt2ZqV7j/S743/w9/337Nywc8PODTs37Mxak4c//dlLdm7YuWHnhp0bdmale4/12h/Aid+xhp0bdm7YuWHnhp1Z69HDPdP0Z55g54adG3Zu2LlhZ1Zz8A07N+zcsHPDzg07s5ajb9i5YeeGnRt2btiZlRx+w84NOzfs3LBzw86s5PAbdm7YuWHnhp0bdmYlh9+wc8PODTs37NywMys5/IadG3Zu2Llh54adWcvRN+zcsHPDzg07N+zMWrces6M/x84NOzfs3LBzw86sdesxO/pz7Nywc8PODTs37Mxqtx6ygz/Hzg07N+zcsHPDzgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMBrvAPEYMNOF4KZagAAAABJRU5ErkJggg==","edgeV":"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"},"summer":{"corner":"iVBORw0KGgoAAAANSUhEUgAAANwAAADcCAYAAAAbWs+BAAAFYklEQVR4nO3abWrdMBCG0e4p+19bC6WFS8iXbWnmlXQO5GevFM88cSH59QsAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgBO8vb39/v/VfRfY1mto77+67wZb+So20cFggoMiP4lNdDCI4KCQ4KCQ4KCQ4KCQ4DhK94KnBdd9PhtLWPKk4BLuwMYSFkxwHCNh0VOCS7gDG1tt0U+5B5u6smAzl2y1OwiO2xKWzB04RsJP9pXOFxyPdS/cKmeLjSG6l26VswXHMJ2Lt8K5YmO4FRZ/h3Phr66f+OlnCo5pOhYx+TyxMZXgBEex6oVMPUtslBCc4ChWuZiJ54iNcokhrHAO3FL1Rkg7Q3C0qVjUpM8XG60EB8VmL2zKZ4uNGClRJH02m+tcjJlvioTP7X6uHWfzgaQFSQgj4XNHSLoL/6Qty6w3RvdnJj7DqvvwYuWFmRFI9x2fSrwTL64uTsWgBHdd4hz5wJ1BVQysI7ruu92ROj8+8WRgswc36w4z/n3ysxFckBGDmzW87vNT75U8M74xanizhpi4POnPIvGZ8WL0IEcOM3Vx0p6B2BaUOtTE5Un53oW2gcQhpy5P5ffbPQMm23Tov7/4arfpM+enRi9AwxJ8Fdh3X2U2eM6MtNgyPImsPL7Fni2VwpdjRmjTwgt/lqQI/O9PRWjDwgt8fqwgZGk6YrsdXcgzY2VNC9QZ2q3whMZQhYvUHdit6ITGcAUL1R3W7ejExjSTlqo7qEfRCY3pBi5Xd0iPoxMaZQ55uw15y4198hzrkLfbo7fcnCfP0TZ+s91+0419wnBfdzRTgoNE3cGIjqN0xyI4jtEdiug4SnckguMo3ZEIjmN0ByI6jtIdh+B45ulfqo/4unDd7jjaguuekV/CP9Q9vJsD7Y6jPLjumQhvgO6B3Rxmdxjl0XXPQnSDdA/r5jC7oygNrnsGghuke1CC2yM40f1Q95AEJ7ijdA9JcII7TvegBLd+cHM3dDPdw7o5yO4oSoNbeE58pHtgN4fYHUZZbIvPic90D+/iALvjKA9u0Tmxie442oKDDt1xCI7jdAciNo7SHYngOEp3JILjON2hiI2jdMciOI7THYzYWNvFX7R2RzMlOL9sZroHf+HQHc6w2PyVByUG/ElRd0BT3myiY6iBf8fXHdH0t5vwuG3SH852hzT97SY8Lin4S/XuoG7FVvRsOMnThbqwVN1hXY6t+PmwsxGLdGOhugO7FFvjc2IXIxfowRLFhxb4zFjJ6KUZsDhLxBb8/EgVvijRob0X/izptNhyRIf23mLPlpk2+O9PZGTvbfCceWrTBYgI7DObPnO+kjj01GWq/H67Z8BgqUNOXKaU7114Cxo91OqFG3VW6r2S58NF6YNMXKD0Z5H4zPgneXjd56feK3lmfCN5cLPuMOPfJz8bwQVJHdisu8z+jPTnJLhmiYPqiG3l6O7cR3BNEgckuPsS78SLtOF0xnZadFX34Z2kocxa4NU+d4Sku/CJzoHMfGMkfG73c+04m2AzF3fVz4YpZr8pUj5bdLSrWNikzxcdrQQHRaoWNe0M0dGiakF3Owcuq3wjJJ4jOspUL2bqWaKjhOAER5GOhUw+T3RMJTjBUaRrEdPPFB1TdC3gaedC60/8Fc4VHcN0L94qZ4uOIbqXbpWzBcdjCQu30vmi45GERXMHjpDyk321O4iOW1IWzD04RsKCpSx6wh3YXMKCpQT307vMvgMbS1gwwXGU7uVKCu67+1ScD1OlBQdbExwUEhwUEhwUEhwUEhwUExsUEhwUExs0EBoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB7+QNmpzJZsNsdkQAAAABJRU5ErkJggg==","edgeH":"iVBORw0KGgoAAAANSUhEUgAAAoAAAAB4CAYAAABik0N+AAAEzUlEQVR4nO3b0WoaYRRG0b6T7/9s6UUoNCFx5tdxj3rWgu+mWjPdnEIC7Z8/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADwaj7MzMzMbNROfwAzMzMza3f6A5iZmZlZu9MfwMzMzMzanf4AZmZmZtbu9AcwMzMzs3anP4CZmZmZtTv9AczMzMys3ekPYGZmZmbtTn8AMzMzM2t3+gOYmZmZWbvTH8DMzMzM2p3+AGZmZmbW7vQHMDMzM7N2AAAAAAAAAAAAAAAAAAAAAAAAAEDlcrl8mJmZmdmc+QbQzMzMbNh8A2hmZmY2bL4BNDMzMxs23wCamZmZDZtvAM3MzMyG7ez/hAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwLO7XC4f/3b2s7wznRs6N3Ru6NzQmZEcfkPnhs4NnRs6N3RmJIff0Lmhc0Pnhs4NnXkbK8f8qPdOoHND54bODZ0bOjOSw2/o3NC5oXND54bOjPT/gW4d6S3vc/ifdG7o3NC5oXNDZ8bae6ir73H0X+nc0Lmhc0Pnhs6M5PAbOjd0bujc0LmhM2PtOdiV1x39z3Ru6NzQuaFzQ2fGOvLwH/6wL0znhs4NnRs6N3RmpK2fXPa+5vCv07mhc0Pnhs4NnXkbq8d4xOE/4rmenc4NnRs6N3Ru6MxI338i2Tq0a+/d8+urn/8uh69zQ+eGzg2dGzoz0k+HtnKcq1/j6Gd5FTo3dG7o3NC5oTOjrR7d6kFufdaUg9e5oXND54bODZ0Z67cD3HGEH1f2iK/30nRu6NzQuaFzQ2dGWzjGawd/9S+Ag9e5onND54bODZ0ZbeMwV47+y/E7+K90bujc0Lmhc0NnRjvo6H88/nP+RM9J54bODZ0bOjd0hk93Hz676NzQuaFzQ+eGzoxzz9E7/v10bujc0Lmhc0NnRnL4DZ0bOjd0bujc0JnX9Nv/PLq2/377YYd/53M8PZ0bOjd0bujc0JmRHH5D54bODZ0bOjd0ZiSH39C5oXND54bODZ1h3WGHz1U6N3Ru6NzQuaEzIzn8hs4NnRs6N3Ru6MxYjr6hc0Pnhs4NnRs68/4O/vcPv33meDo3dG7o3NC5oTOjPOAfwe753HF0bujc0Lmhc0NnRln4n0fLR3/D13hbOjd0bujc0LmhM6P8dow7DnL3wR/09V6azg2dGzo3dG7ozDirB7h6nFufNeX4dW7o3NC5oXNDZ0a55ehWj/OWz323vwA6N3Ru6NzQuaEzI91z9N/fu+fXbzn+O/+IT0Hnhs4NnRs6N3RmpNUDu/b+W1874rmenc4NnRs6N3Ru6Awbtn4i2fuaY75O54bODZ0bOjd0ZqStw733dT7p3NC5oXND54bOjLPnJ5eV1x3/z3Ru6NzQuaFzQ2fG2Xuwq+9x/F/p3NC5oXND54bOjOTwGzo3dG7o3NC5oTPjrBzqLe9z/J90bujc0Lmhc0NnRlo50Ee9dwKdGzo3dG7o3NCZkRx+Q+eGzg2dGzo3dIYNjrmhc0Pnhs4NnRs6M5LDb+jc0Lmhc0Pnhs6M5PAbOjd0bujc0LmhMwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADwvv4CYosx6ZoOBAMAAAAASUVORK5CYII=","edgeV":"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"},"easter":{"corner":"iVBORw0KGgoAAAANSUhEUgAAANwAAADcCAYAAAAbWs+BAAAD8ElEQVR4nO3bQa5bVwxEQe/6L99BDA/skQdOdHjJKqDnEroJAdLTt28AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACw39fX1/f6NcAa/x7U36Z+DzDaf3Fkjg/+4P88NIcHHz4yx8dp9aE5Ok6oj8vhcUJ9TA6PM+oDcnScUR+Oo+OM+mAcHWfUh+LoOKE+DofHKfVRODjOqA/C0XFGfQiOjjPqA3B0nFEP39FxRj34Cak74Ih66JNSd8EB9cgnpe6C5eqBT0zdCUvVw56cuhsWqkc9OXU3LFMP+oXUHbFIPeYXUnfEEvWQX0rdFQvUI34pdVc8rh7wi6k742H1eF9M3RmPqof7curueFA92pdTd8dj6sFuSN0hD6nHuiF1hzyiHuqm1F3ygHqkm1J3yXD1QDem7pTB6nFuTN0pg9Xj3Ji6U4aqh7k5dbcMVI9yc+puGage5ebU3TJQPcrNqbtlmHqQF1J3zCD1GC+k7phB6jFeSN0xQ9RDvJS6awaoR3gpddcMUI/wUuquGaAe4aXUXTNAPcJLqbsmVg/wYurOCdXju5i6c0L1+C6m7pxQPb6LqTsnVI/vYurOCf0cgHwoDu62fICHwzH14IRT6rEJZ9RDE0d3Sj0ycXCn1CMTB3dOPTThlHpswjn14C6Ha3551Eg+FI93HVY/U3g5dfcE6tFdTt09gXp0l1N3T6Ae3eXU3ROoR3c5dfcE6tFdTt09gXp0l1N3T6Ae3eXU3ROoR3c5dfcE6tFdTt09gXp0l1N3T6Ae3eXU3ROph3cxdeeE6vFdTN05oXp8F1N3TugPw5C//N+bg+M3ju3zR1d3TsjBOTg+yME5OD7MwX3u4OquGcCn3GeOzcHxg28qP3NsDo4f6t+lLqXumgHqEV5K3TVD1EO8kLpjBqnHeCF1xwxSj/FC6o4Zph7k5tTdMlA9ys2pu2WgepSbU3fLQPUoN6fulqHqYW5M3SmD1ePcmLpTBqvHuTF1pwxXD3RT6i55QD3STam75BH1UDek7pCH1GPdkLpDHlMP9uXU3fGgerQvp+6OR9XDfTF1ZzysHu+LqTvjcfWAX0rdFQvUI34pdVcsUQ/5hdQdsUg95hdSd8Qy9aAnp+6GhepRT07dDUvVw56YuhOWqwc+KXUXHFCPfFLqLjiiHvqE1B1wTD14x8Y59fAdG+fUB+DYOKc+BMfGOfVBODZOqY/CwXFSfRwOjXPqQ3FsnFMfjGPjnPpwHBvn1Afk2DipPiaHxkn1cTk0zqkPzbFxliODgEODiCODQRwUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAANz0D8BUSm+ozkyRAAAAAElFTkSuQmCC","edgeH":"iVBORw0KGgoAAAANSUhEUgAAAoAAAAB4CAYAAABik0N+AAAD90lEQVR4nO3bYUqWYRRFUefk4Bz+F0GQEKGl7kudteD8f9pc4SX06QkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP41DzMzMzOb2vkDzMzMzKzd+QPMzMzMrN35A8zMzMys3fkDzMzMzKzd+QPMzMzMrN35A8zMzMys3fkDzMzMzKzd+QPMzMzMrN35A8zMzMys3fkDzMzMzKzd+QPMzMzMrN35A8zMzMys3fkDzMzMzKwdAAAAAAAAAAAAAAAAAAAAAAAAAFB5fn5+mJmZmdnOfACamZmZjc0HoJmZmdnYfACamZmZjc0HoJmZmdnYfACamZmZje36j5ABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACA0MvLy+P6DQt0bujc0Lmhc0NnJnw/9Ld2/cb/gc4NnRs6N3Ru6MyU9xy8H4CP07mhc0Pnhs4NnZnzN0fv+P+czg2dGzo3dG7ozJyPHL3jfz+dGzo3dG7o3NCZOZ9x9I7/bTo3dG7o3NC5oTNzPvPoHf/v6dzQuaFzQ+eGzsz5iqN3/L/SuaFzQ+eGzg2dmeTwGzo3dG7o3NC5oTNzvvLoHf9POjd0bujc0LmhM5McfkPnhs4NnRs6N3RmTnH0jl/nis4NnRs6N3RmksNv6NzQuaFzQ+eGzswpj375+HVu6NzQuaFzQ2cmOfyGzg2dGzo3dG7ozCSH39C5oXND54bODZ2Z5PAbOjd0bujc0LmhM5McfkPnhs4NnRs6N3RmzsXRLx6/zg2dGzo3dG7ozKrH4Zbo3NC5oXND54bOTHL4DZ0bOjd0bujc0JlJDr+hc0Pnhs4NnRs6s8fvPjR0bujc0Lmhc0NnJjn8hs4NnRs6N3Ru6Mwkh9/QuaFzQ+eGzg2dmeTwGzo3dG7o3NC5oTOTHH5D54bODZ0bOjd0ZtarQ/zyLR+9zg2dGzo3dG7ozKTq6F8f//W/+YLODZ0bOjd0bujMJP/t3dC5oXND54bODZ2Z5PAbOjd0bujc0LmhM5McfkPnhs4NnRs6N3RmlqNv6NzQuaFzQ+eGzkxy+A2dGzo3dG7o3NCZWY6+oXND54bODZ0bOjPJ4Td0bujc0Lmhc0NnZjn6hs4NnRs6N3Ru6Mwkh9/QuaFzQ+eGzg2dmeXoGzo3dG7o3NC5oTOzHH1D54bODZ0bOjd0Zpajb+jc0Lmhc0Pnhs7McvQNnRs6N3Ru6NzQmVmOvqFzQ+eGzg2dGzozzcE3dG7o3NC5oXNDZ/jxg3D9hgU6N3Ru6NzQuaEzAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAzvgGmeGRqrgKojAAAAABJRU5ErkJggg==","edgeV":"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"},"halloween":{"corner":"iVBORw0KGgoAAAANSUhEUgAAANwAAADcCAYAAAAbWs+BAAADlklEQVR4nO3dQU4jQRBEUe7E/c82SLMYWcAYY3dlZFW+J/WGhSl1xRdiA29vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAdPf+/v7n9kmfB470OTTRwSL3YhMdXOiR2AQHL3o0NMHBi34bm+DgSWKDAs+EJjZ4gtigiNiggNCgiNigiNiggNCgiNigiNiggNCgiNigiNiggNCgiNigiNigiNCgiNigkNjgQs/+biZCeEBFYAJkrHRcAuR4C4L4+/z0NfExxm0EV4dw+7mfn1XfR3y0dC+KnYK799npdwzf/TunY4MTHjGvDHb34IRHmSsHu3twwmOZlYPdPTjhcamqwe4enOh4SWKwuwcnPJ6SHuzuwYmOh3Qa7O7BCY+7ug529+BExxfdB7t7cKLjn6sGJTjR8YMrxyQ40XHH1UMSnOj4jxUjEpzo+MaqAQlOdHyycjyCEx03Vg9HcKLjhuAER5GK0QhOdBT/iTrBiW60yrEITnTjCa7P+QV3uOqhCE50owmu1/kFd7DESAQnurEE1+/8gjtUaiCCE91Igut5fsEdKDkOwYlunAbjEJzg5mgwDsEJbob0MAQnulHSoxCc4EZJj0JwghsjPQjBiW6U9BgEJ7hR0mMQnOBGSY9BcIIbJT0GwQlulPQYBCe4MdJDEJzoRkmPQHCCGyU9AsEJbpT0CAQnuFHSIxCc4EZJj0BwghslPQLBCW6U9AgEJ7hR0iMQnODGSQ9BcGIbJT0GwQlulPQYBCe4UdJjEJzgRkmPQXCCGyU9BsEJbpz0IAQntlHSoxCc4EZJj0JwghunwTAEJ7Y5GoxDcIKbo8E4BCe4WQTX8/xiO5Tgep5fcAcTXL/zi+1ggut3fsEdTnC9zi+2wwmu1/kFN4Dg+pxfbAMIrs/5BTeE4HqcX2yDCC5/frENI7i+waW3wQKCExzFBNcvuPQmWExwfYJLb4EigssHl94AxQSXCy5994QIrj649J0TJri64NJ3TRM7DHb34NJ3TDMbDHbb4NJ3S1NdB7tzcOk7ZQOdBrtrcOk7ZDPpwe4cXPru2JjghEYxwYmNAMEJjQDBCY2AicGl3zm8/WawuwaXfsfwxXej3Tk4obGNqyKoDM5PM46wQ3DpdwTLdAgu/Q4g5pXoBAZr3QYHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGzrA6BMOZ5xtDJvAAAAAElFTkSuQmCC","edgeH":"iVBORw0KGgoAAAANSUhEUgAAAoAAAAB4CAYAAABik0N+AAAEEUlEQVR4nO3bQW4TURBF0eyp97+2IAaIgGJsMH2r4zpHemKQyfdVBZkBb28AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPDVvJuZmZnZqo0/wMzMzMzajT/AzMzMzNqNP8DMzMzM2o0/wMzMzMzajT/AzMzMzNqNP8DMzMzM2o0/wMzMzMzajT/AzMzMzNqNP8DMzMzM2o0/wMzMzMzajT/AzMzMzNqNP8DMzMzM2o0/wMzMzMzaAQAAAAAAAAAAAAAAAAAAAAAAAACV4zjezczMzGzPfAE0MzMzWzZfAM3MzMyWzRdAMzMzs2XzBdDMzMxs2XwBNDMzM1u26f+EDAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMD1HcfxPv2GDXRu6NzQuaFzQ2dW+X7wHzf9nlelc0Pnhs4NnRs6s46jb+jc0Lmhc0Pnhs6s4+gbOjd0bujc0LmhM6v8fvCO/hw6N3Ru6NzQuaEz6zj4hr9cGjo3dG7o3NCYdRx9Q+eGzg2dGzo3dGYV/6ps6NzQuaFzQ+eGzqzx2bE7/v9P54bODZ0bOjd0ZoU7B/7Ln34R/p3ODZ0bOjd0bujMKh+P+9Zh//jZvZ/7BbhN54bODZ0bOjd0ZpV7x/vM4fsF+Ennhs4NnRs6N3Rmnb853mcOf/vx69zQuaFzQ+eGzqzz2XGeefhbj1/nhs4NnRs6N3RmnVuHefbhbzt+nRs6N3Ru6NzQmXX+dJTF4W85fp0bOjd0bujc0Jl17h1kdfivfvw6N3Ru6NzQuaEzKzn8hs4NnRs6N3Ru6Mw6jxxjefivevw6N3Ru6NzQuaEzKzn8hs4NnRs6N3Ru6Mw6jx5iffivdvw6N3Ru6NzQuaEzKzn8hs4NnRs6N3Ru6MxKDr+hc0Pnhs4NnRs6s5LDb+jc0Lmhc0Pnhs6s5PAbOjd0bujc0LmhMys5/IbODZ0bOjd0bujMSg6/oXND54bODZ0bOrOSw2/o3NC5oXND54bOrOTwGzo3dG7o3NC5oTNrXfHwp5ucQeeGzg2dGzo3dGYlh9/QuaFzQ+eGzg2dWetKhz/d4kw6N3Ru6NzQuaEzKzn8hs4NnRs6N3Ru6MxaVzj86QYFnRs6N3Ru6NzQmbUmD3/6s5d0bujc0Lmhc0Nn1po4/OnPPEHnhs4NnRs6N3RmrfLwpz/rJJ0bOjd0bujc0Jm1isOf/oxXoHND54bODZ0bOrPaGYc//ZmuSOeGzg2dGzo3dGa7pw9/+gN8ETo3dG7o3NC5oTM8cvjTb3wFOjd0bujc0LmhMwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcF3fACFZLNgXvtQZAAAAAElFTkSuQmCC","edgeV":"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"},"thanksgiving":{"corner":"iVBORw0KGgoAAAANSUhEUgAAANwAAADcCAYAAAAbWs+BAAADPElEQVR4nO3VS24cQQxEQd1p7n82eaONZX3amC4mh4wAel8g+iHf3gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA7vR4PN6vfOl3wsu6Gpnw4AnPhCY8uOjO0EQH3zgVmujgk4rYRMd6laGJjtVSsQmOdZKxiY5V0qEJjjXSkYmONdJxCY410mGJjjUCAf3zCY4VQov1X9GlbwS36BSblWO0RGyCY6WOsQmOkVKxPbNuguMldY1NcIyTjO3ZdRMdL6drbIJjnAnrJjheQufYBMco6djuXDfB0V7n2ATHKOnY7l43wdFWOrQT6yY42krHdmLdBEdL6dBOrZvgaCcd2sl1ExztpEM7uW6Co5V0aKfXTXC0kY6sYt0ERxvp0CrWTXC0kI6sat0ERwvp0KrWTXDEpSOrXDfBEZcOrXLdBEdUOrLqdRMcUenQrBtrpCOzbqySDq163QRHTDqyxLoJjph0aIl1ExwR6chS6yY4ItKhWTfWSEdm3VglHVpq3QRHuXRkyXUTHOXSoSXXTXCUSkdm3VglHZp1Y5V0aMl1Exyl0qGl101wlEqHZt1YIx2adWOVdGjpdRMcpdKxpddNcJRJh2bdWCUdm3Vjlc6xCY5R0rFZN1bpHJvgGKdzcIVvgPM6x2bdGKdzcNaNcbrGJjjGsW5io1DX2ATHSF2DK34H1OgYm3VjJOsmOAp1jM26MVbH4KwbY3WLTXCMZd2gULfYBMdo3YITG6N1ik1wjNcpOLExWqfYBMd4nYITG+N1iU1wrNAlOLGxQofYBMcaHYITGyt0iE1wrNEhOLGxRjo2wbFKOjixsYp1g0LWDQpZNyhk3aDQ9HVL3xf+Yt2gkHWDQlPXLX1X+JJ1g0LWDQpNW7f0PeFH1g0KWTcoNGXd0neESyYEl74hXHbzj2/d4DenohMbfKEiDLHBh3Q4YmOVdDxiY5V0QGJjnXRIYmOVdExiY5V0UGJjnXRYYmOVdFxiY510ZGJjlXRoYmMdsUEhsUExoUExsUExoUExoUGA0CBAZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPf7AyUF+LduB+T5AAAAAElFTkSuQmCC","edgeH":"iVBORw0KGgoAAAANSUhEUgAAAoAAAAB4CAYAAABik0N+AAAD+ElEQVR4nO3bMU4DQRBFQe609z+bkciQDPauR28wXSX9fHnqwBPw8QEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAO/mZmZmZmajtv0DzMzMzKzd9g8wMzMzs3bbP8DMzMzM2m3/ADMzMzNrt/0DzMzMzKzd9g8wMzMzs3bbP8DMzMzM2m3/ADMzMzNrt/0DzMzMzKzd9g8wMzMzs3bbP8DMzMzM2m3/ADMzMzNrt/0DzMzMzKwdAAAAAAAAAAAAAAAAAAAAAAAAAFA5juNmZmZmZnPmB6CZmZnZsPkBaGZmZjZsfgCamZmZDZsfgGZmZmbD5gegmZmZ2bDt/idkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYKPjOG73tvu7/hudGzo3dG7o3NCZcX46ese/ls4NnRs6N3Ru6Mwojw7e8a+hc0Pnhs4NnRs6M86Zo3f41+nc0Lmhc0Pnhs6M8+Shf83hX6dzQ+eGzg2dGzozzomXzrfDd/zn6NzQuaFzQ+eGzoxz9ugd/jU6N3Ru6NzQuaEzI73y6nH4z9O5oXND54bODZ0Z59VXj8N/js4NnRs6N3Ru6Mw4zx79b68eh/+Yzg2dGzo3dG7ozEgrXj0O/zGdGzo3dG7o3NCZcVa9ehz+73Ru6NzQuaFzQ2fGuXL0Dv88nRs6N3Ru6NzQmZFWvnoc/s90bujc0Lmhc0Nnxln96nH49+nc0Lmhc0Pnhs6M5NXT0Lmhc0Pnhs4NnRnHq6ehc0Pnhs4NnRs6M9LqV4/Dv0/nhs4NnRs6N3RmpLNH7/Cv0bmhc0Pnhs4NnRnHq6ehc0Pnhs4NnRs6M9LZo3f41+jc0Lmhc0Pnhs6MtPrV4/Dv07mhc0Pnhs4NnRnn7NF79Vyjc0Pnhs4NnRs6M5JXT0Pnhs4NnRs6N3RmpDNH7/Cv07mhc0Pnhs4NnRnJq6ehc0Pnhs4NnRs6M45XT0Pnhs4NnRs6N3RmJK+ehs4NnRs6N3Ru6MxIXj0NnRs6N3Ru6NzQmZG8eho6N3Ru6NzQuaEzI6169ez+O/46nRs6N3Ru6NzQmZG8eho6N3Ru6NzQuaEzI3n1NHRu6NzQuaFzQ2dGevXVs/v734XODZ0bOjd0bujMSA6/oXND54bODZ0bOjPSo8N29Gvo3NC5oXND54bOjOXoGzo3dG7o3NC5oTMjOfqGzg2dGzo3dG7ozEiOvqFzQ+eGzg2dGzozloNv6NzQuaFzQ+eGzozl6Bs6N3Ru6NzQuaEzAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAb+8Tpkl15py+2k0AAAAASUVORK5CYII=","edgeV":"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"}};

var MEAT_SHEET_COPIES = 4;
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

function pantryFrameBlob(season, part) {
  var pack = (typeof PANTRY_FRAME !== "undefined" && (PANTRY_FRAME[season] || PANTRY_FRAME.spring)) || null;
  var data = pack && pack[part] ? pack[part] : PANTRY_ART[season] || PANTRY_ART.spring;
  return Utilities.newBlob(Utilities.base64Decode(data), "image/png", part + ".png");
}

function pantryPutImage(cell, blob, width, height) {
  var image = cell.appendImage(blob);
  image.setWidth(width);
  image.setHeight(height);
}

function pantryStyleLine(paragraph, line, index) {
  if (!paragraph) return;
  var size = 16;
  if (index === 0) size = 32;
  else if (index === 1) size = 28;
  else if (line === "While supplies last") size = 16;
  else if (line) size = 24;
  if (paragraph.setFontSize) paragraph.setFontSize(size);
  if (paragraph.setBold && (index === 0 || index === 1)) paragraph.setBold(true);
  if (paragraph.setForegroundColor) paragraph.setForegroundColor("#000000");
}

function pantryAppendSheet(body, lines, season) {
  var corner = 100;
  var edge = 42;
  var table = body.appendTable([["", "", ""], ["", "", ""], ["", "", ""]]);
  if (table.setBorderWidth) table.setBorderWidth(0);
  try {
    table.setColumnWidth(0, corner);
    table.setColumnWidth(1, 360);
    table.setColumnWidth(2, corner);
  } catch (error) { /* the pictures still set their own size */ }
  function cell(row, col) { return table.getCell(row, col); }
  pantryPutImage(cell(0, 0), pantryFrameBlob(season, "corner"), corner, corner);
  pantryPutImage(cell(0, 2), pantryFrameBlob(season, "corner"), corner, corner);
  pantryPutImage(cell(2, 0), pantryFrameBlob(season, "corner"), corner, corner);
  pantryPutImage(cell(2, 2), pantryFrameBlob(season, "corner"), corner, corner);
  pantryPutImage(cell(0, 1), pantryFrameBlob(season, "edgeH"), 340, edge);
  pantryPutImage(cell(2, 1), pantryFrameBlob(season, "edgeH"), 340, edge);
  pantryPutImage(cell(1, 0), pantryFrameBlob(season, "edgeV"), edge, 360);
  pantryPutImage(cell(1, 2), pantryFrameBlob(season, "edgeV"), edge, 360);
  var middle = cell(1, 1);
  lines.forEach(function (line, index) {
    var paragraph = null;
    if (index === 0 && middle.getChild) {
      try { paragraph = middle.getChild(0); } catch (error) { paragraph = null; }
    }
    if (paragraph && paragraph.setText) paragraph.setText(line);
    else paragraph = middle.appendParagraph ? middle.appendParagraph(line) : body.appendParagraph(line);
    pantryStyleLine(paragraph, line, index);
  });
}

function pantryFillDoc(doc, lines, season) {
  var body = doc.getBody();
  body.clear();
  try {
    body.setPageWidth(612);
    body.setPageHeight(792);
    body.setMarginTop(28);
    body.setMarginBottom(28);
    body.setMarginLeft(28);
    body.setMarginRight(28);
  } catch (error) { /* older docs keep their page setup */ }
  try {
    var oldHeader = doc.getHeader && doc.getHeader();
    if (oldHeader && oldHeader.clear) oldHeader.clear();
    var oldFooter = doc.getFooter && doc.getFooter();
    if (oldFooter && oldFooter.clear) oldFooter.clear();
  } catch (error) { /* a missing header is fine */ }
  var copies = typeof MEAT_SHEET_COPIES === "number" ? MEAT_SHEET_COPIES : 4;
  for (var copy = 0; copy < copies; copy++) {
    if (copy > 0 && body.appendPageBreak) body.appendPageBreak();
    pantryAppendSheet(body, lines, season);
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

