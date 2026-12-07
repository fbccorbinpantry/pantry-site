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

var PANTRY_FRAME = {"winter":{"corner":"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","edgeH":"iVBORw0KGgoAAAANSUhEUgAAAoAAAAB4CAYAAABik0N+AAAFLElEQVR4nO3dAW4aZxRG0ex/B6wla/FaXFWKW4Jh+LGHizzvHOmTWjvBztVDgjRtf/0CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACApzudTu9mZmZmNmdeAJqZmZkNmxeAZmZmZsPmBaCZmZnZsHkBaGZmZjZsXgCamZmZDdur/yVkAAAAAAAAAAAAAAAAAADgk9+/f7+bmZmZ2Zx5AWhmZmY2bF4AmpmZmQ3bq/8JNAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADnTqfT+6u/hwl0bujc0Lmhc0Nnxvn36D/26u/lyHRu6NzQuaFzQ2fGOD/0y8P3JNiPzg2dGzo3dG7ozEjnx35rr/4ej0Dnhs4NnRs6N3RmLEff0Lmhc0Pnhs4NnRnL0Td0bujc0Lmhc0NnxnL0DZ0bOjd0bujc0Jkxzg/98vA9Cfajc0Pnhs4NnRs6cyirR7v15x4efYzdvvkfROeGzg2dGzo3dGasPY5/r69xZDo3dG7o3NC5oTMjXB7s5VFuHenq0W895iNPmJ9M54bODZ0bOjd0ZqytA753lCuHe+sxpx29zg2dGzo3dG7ozFi3jnHvw59+9Do3dG7o3NC5oTPjXDvG1eO/d8D3jn7S8evc0Lmhc0Pnhs6Ms3WMK8f5yOe/8vhHoXND54bODZ0bOsOFleNc/Zzjvk3nhs4NnRs6N3RmlEfeoax83BPgOp0bOjd0bujc0JmRbh3ptY9v/f29nzudzg2dGzo3dG7oDFfce1fjsPehc0Pnhs4NnRs6M9bHgb+9vf03R78/nRs6N3Ru6NzQmbGuHf6rv6cj0rmhc0Pnhs4NnRnl8re5z9/1ePezH50bOjd0bujc0JlDunXAK3/mYesJ4InxN50bOjd0bujc0JmRHjnoex9beUJMpXND54bODZ0bOjPeysFufdyxr9G5oXND54bODZ05pFvvSh55t3Lvc999/CPQuaFzQ+eGzg2dGenaAd7a1mM88/GPQOeGzg2dGzo3dGa0W4e4cpQrn798vKkHr3ND54bODZ0bOjPO1juRlXc9qz/m3tc6Op0bOjd0bujc0Jlx7h361mGuHvDWY045fp0bOjd0bujc0JmxVg/98ud89V3MtSfCN38JP4LODZ0bOjd0bujMaHsc/VePfxKdGzo3dG7o3NCZsVaO8fz/e3hre3ydI9O5oXND54bODZ3hj5VD/+4TAZ0rOjd0bujc0Jlx9jh6x3+fzg2dGzo3dG7ozDh7Hr3jv03nhs4NnRs6N3RmnGccveP/TOeGzg2dGzo3dGYsR9/QuaFzQ+eGzg2dGcnhN3Ru6NzQuaFzQ2fGecbRO/7PdG7o3NC5oXNDZ0Z55sF7AvxP54bODZ0bOjd0ZpyvHO/5f/Xc8a/RuaFzQ+eGzg2dGee7R+/41+jc0Lmhc0Pnhs6MtMfRf/X4X/1rL+nc0Lmhc0Pnhs6M8+ih7n34U45f54bODZ0bOjd0Zpw9Dv3eHL/OFZ0bOjd0bujMSM8++keO/9Utnknnhs4NnRs6N3RmnO++6/l4nMu/9u7nbzo3dG7o3NC5oTMj7XX45xz+Zzo3dG7o3NC5oTMjPXKMK0f/4dqPnXz4Ojd0bujc0LmhMyO94ggnHr7ODZ0bOjd0bujMSK88vkmHr3ND54bODZ0bOgMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABU/gEYHWt8P2Ze0QAAAABJRU5ErkJggg==","edgeV":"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"},"spring":{"corner":"iVBORw0KGgoAAAANSUhEUgAAANwAAADcCAYAAAAbWs+BAAADYUlEQVR4nO3Ty20QURBEUeefkmNxLCCxYAEy2OCZ29PvHKnW8+mqlxcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlnh7e/v2mWx5Ntzqs2X/qgFUz4XEVxT+XwZQPRcSVxT+o+Uvnw23u7rwfyp++Wy43V2F/7X81XMhU5S+HJzRkakKPyH1v+cwdeEnpL4BB6nLPiH1DThEXfRJqW/BAeqST0p9C5arCz4x9U1YrC73xNQ3YbG63BNT34Sl6mJPTn0bFqpLPTn1bVioLvXk1LdhobrUk1PfhoXqUk9OfRsWqks9OfVtWKgu9eTUt2GhutSTU9+GhepST059GxaqSz059W1Yqi72xNQ3YbG63BNT34RF6jI/MfXNeKC6tBtS35CHqIu6KfUtGawu5+bUt2WYupAnpL4xQ9RFPCn1rYnVBfxMXl9f3039bkbHX9XF+9+RPXl89e0J1KW7YmxPGV19e25WF+6qoT1peHUHuFFdtjvGNn10dQe4SV00gzO6o9Qlu3Ns00dXd4GL1QUrxmZ0ZOpyGZzBHaUul8EZ3FHqclVjmzy6uhNcqC6XwRncUepyGZzBHaUul8EZ3FHqchmcwR2lLpfBGdxR6nIZnMEdpS5XObr6Gw3uQHW5DM7gjlKXy+AM7jh1wYrR1d9mbAerS3b36OpvMjjGju6kwdUd4EZ12e4aXf0tBsdPdeGuHF797sbGb+rSXTW6+p0NjnfVxfuq8dXvZmx8WF3Ak1LfmiHqIp6Q+sYMUxdyc+rbMlhdzk2pb8lD1EXdkPqGPFBd2iemvhmL1GWemPomLFaXe2Lqm7BUXezJqW/DQnWpJ6e+DQvVpZ6c+jYsVJd6curbsFBd6smpb8NCdaknp74NC9Wlnpz6NixUl3py6tuwUF3qyalvw0J1qSenvg1L1cWemPomLFaXe2Lqm7BYXe6JqW/CcnXBJ6W+BQeoSz4p9S04RF30CalvwEHqsk9IfQMOUxfe2DhOWXhj40gnDa7+1/BDWXhj40hl4Y2NY1WFNzSOVhXe0DhaWXZDAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABgpe8UjEizTMDLrgAAAABJRU5ErkJggg==","edgeH":"iVBORw0KGgoAAAANSUhEUgAAAoAAAAB4CAYAAABik0N+AAADT0lEQVR4nO3bUUojURRFUec/g4ylxpKxxK/uFo1tpSrZT7hrwfkLQm1uoER8ewMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAICXu1wuNzMzMzObMy+AZmZmZsPmBdDMzMxs2LwAmpmZmQ2bF0AzMzOzYfMCaGZmZjZsq/8JGQAAAAAAAAAAAAAAAAAA+GLbtpuZmZmZzZkXQDMzM7Nh8wJoZmZmNmyr/wINAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABPdL1eb3/2jM9xn84NnRs6N3Ru6MwoHw/58458jvt0bujc0Lmhc0NnxvnfMX886r2f4z6dGzo3dG7o3NCZcfYc86Nb/Uy/kc4NnRs6N3Ru6Mw4rzh6x/+Vzg2dGzo3dG7ozEgOv6FzQ+eGzg2dGzozksNv6NzQuaFzQ+eGzozk8Bs6N3Ru6NzQuaEzIzn8hs4NnRs6N3Ru6Mw4rzx6x/+Pzg2dGzo3dG7ozCjFwfsC6FzRuaFzQ+eGzoxz9HC3bfs7x/8znRs6N3Ru6NzQmZHOHPznOfzv6dzQuaFzQ+eGzozz6KE++/CnHL/ODZ0bOjd0bujMSM88er/9fE/nhs4NnRs6N3RmJIff0Lmhc0Pnhs4NnRnJ4Td0bujc0Lmhc0NnRnr0SH86/iM/b3WDgs4NnRs6N3Ru6MxYKw9/9bOXdG7o3NC5oXNDZ0Z69FjvfQGO/ozVz17SuaFzQ+eGzg2dGevo4Z7Z6mdeQeeGzg2dGzo3dGY0B9/QuaFzQ+eGzg2dGcvRN3Ru6NzQuaFzQ2dGcvgNnRs6N3Ru6NzQmZEcfkPnhs4NnRs6N3RmJIff0Lmhc0Pnhs4NnRnJ4Td0bujc0Lmhc0NnxnL0DZ0bOjd0bujc0Jmx9h6zoz9H54bODZ0bOjd0Zqy9x+zoz9G5oXND54bODZ0Zbe8hO/hzdG7o3NC5oXNDZwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOA13gG5YNDCPLlhawAAAABJRU5ErkJggg==","edgeV":"iVBORw0KGgoAAAANSUhEUgAAAHgAAAKACAYAAABXOryPAAAId0lEQVR4nO3dUarqyhZA0ep/D05bTltuW+77ChjZbqPe+FzTMSF/EioMioTEotY6qT9//vz703Hr93///v13O84ak/7DAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHK8C/M8///y7Hf/F7zJNB74Euz6e+V2uycC/oV3iHf1dsqnAR9AePf6f13NaE4HPwM0iAwa8C/CwAAPeBXhY04DPxE0iTwF+B2wSegLws0CXY/1a5CLw5RivD8AfBvzqzH0VeDxyDfg33K+cxYAB7wI8rBqwe/BVnw68PEW/VhH4J+hnz/GuazytCcDLm6znmwK8BfbBpgEvX5MeCzDgXYCHBRjwLsDDmgi8/C/6eFOBl5UNx5oMvKxNut904K2jYF8Du1UB1o0AxwMcD3A8wPEAxwMcD3A8wPEAxwMcD3A8wPEAxwMcD3A8wPEAxwMcD3A8wPEAxwMcD3A8wPEAxwMcD3A8wPEAxwMcD3A8wPEAxwMcD3A8wPEAxwMcD3A8wPEAxwMcD3A8wPEAxwMcD3A8wPEAxwMcD3A8wPEAxwMcD3A8wPEAxwMcrwJs78IbTQe2++idJgPbP/hAU4HtAH6wicBn4GaRAQPeBXhYgAHvAjysacBn4iaRpwC/AzYJPQH4WaDLsX4tchH4cozXB+APA3515r4KPB65Bvwb7lfOYsCAdwEeVg3YPfiqTwdenqJfqwj8E/Sz53jXNZ7WBODlTdbzTQHeAvtg04CXr0mPBRjwLsDDAgx4F+BhTQRe/hd9vKnAy8qGY00GXtYm3W868NZRsK+B3aoA60aA4wGOBzge4HiA4wGOBzge4HiA4wGOBzge4HiA4wGOBzge4HiA4wGOBzge4HiA4wGOBzge4HiA4wGOBzge4HiA4wGOBzge4HiA4wGOBzge4HiA4wGOBzge4HiA4wGOBzge4HiA4wGOBzge4HiA4wGOBzge4HiA4wGOBzge4HiA4wGOVwG2d+GNpgPbffROk4HtH3ygqcB2AD/YROAzcLPIgAHvAjwswIB3AR7WNOAzcZPIU4DfAZuEngD8LNDlWL8WuQh8OcbrA/CHAb86c18FHo9cA/4N9ytnMWDAuwAPqwbsHnzVpwMvT9GvVQT+CfrZc7zrGk9rAvDyJuv5pgBvgX2wacDL16THAgx4F+BhAQa8C/CwJgIv/4s+3lTgZWXDsSYDL2uT7jcdeOso2NfAblWAdSPA8QDHAxwPcDzA8QDHAxwPcDzA8QDHAxwPcDzA8QDHAxwPcDzA8QDHAxwPcDzA8QDHAxwPcDzA8QDHAxwPcDzA8QDHAxwPcDzA8QDHAxwPcDzA8QDHAxwPcDzA8QDHAxwPcDzA8QDHAxwPcDzA8QDHAxwPcDzA8QDHAxwPcDzA8QDHqwDbu/BG04HtPnqnycD2Dz7QVGA7gB9sIvAZuFlkwIB3AR4WYMC7AA9rGvCZuEnkKcDvgE1CTwB+FuhyrF+LXAS+HOP1AfjDgF+dua8Cj0euAf+G+5WzGDDgXYCHVQN2D77q04GXp+jXKgL/BP3sOd51jac1AXh5k/V8U4C3wD7YNODla9JjAQa8C/CwAAPeBXhYE4GX/0UfbyrwsrLhWJOBl7VJ95sOvHUU7GtgtyrAuhHgeIDjAY4HOB7geIDjAY4HOB7geIDjAY4HOB7geIDjAY4HOB7geIDjAY4HOB7geIDjAY4HOB7geIDjAY4HOB7geIDjAY4HOB7geIDjAY4HOB7geIDjAY4HOB7geIDjAY4HOB7geIDjAY4HOB7geIDjAY4HOB7geIDjAY4HOB7geIDjVYDtXXij6cB2H73TZGD7Bx9oKrAdwA82EfgM3CwyYMC7AA8LMOBdgIc1DfhM3CTyFOB3wCahJwA/C3Q51q9FLgJfjvH6APxhwK/O3FeBxyPXgH/D/cpZDBjwLsDDqgG7B1/16cDLU/RrFYF/gn72HO+6xtOaALy8yXq+KcBbYB9sGvDyNemxAAPeBXhYgAHvAjysicDL/6KPNxV4WdlwrMnAy9qk+00H3joK9jWwWxVg3QhwPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxAMcDHA9wPMDxKsD2LrzRdGC7j95pMrD9gw80FdgO4AebCHwGbhYZMOBdgIcFGPAuwMOaBnwmbhJ5CvA7YJPQE4CfBboc69ciF4Evx3h9AP4w4Fdn7qvA45FrwL/hfuUsBgx4F+Bh1YDdg6/6dODlKfq1isA/QT97jndd42lNAF7eZD3fFOAtsA82DXj5mvRYgAHvAjwswIB3AR7WRODlf9HHmwq8rGw41mTgZW3S/aYDbx0F+xrYrQqwbgQ4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gOMBjgc4HuB4gD+j/wGJWdDCuWWy0wAAAABJRU5ErkJggg=="},"summer":{"corner":"iVBORw0KGgoAAAANSUhEUgAAANwAAADcCAYAAAAbWs+BAAAEmElEQVR4nO3bW2ojSxBF0Z7/DDxJT6EbLhYYYV/Lqso4p5RrgX4rk4rYfnzozx8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgB+9vb39vX3Sd4GX9jk20cFigoNBgoNBgoNBgoNBgoNBgoNBgmMbDUveFFzDHXhRLYvuHmyhZcHcgy18tWCJJWu9g+A4XcOiNZ4vNpZoWLbG8wXHMumFaztbbCyVXrq2swXHcsnFazpXbIxpWvxXPhf+k/qJ33Km4BiXWMSG88RGhOBg2PRCps8SG1GCg2GTi5k8R2zU2CG4FefAU6Z+I6TOEBx1JhY18XyxUUlwMGz1wk4/W2xUExwMW7m4k88VG5exaoGnnik2LkVwvLTGRVmxyBPPa32H6bvwoXVpVv8vd9Zzdnt3HPTdcBqG1Hinm8a7Nc+SDz8NKT2otvvctN2rfY588siwUgNruce9lns1z44ftA4vff5X0ndqnRW/9Oggp4fZuEDJ99A2Hw4y1D5msgFDzjODDV196O/v73+/+6Tv9p2rv3MOutL/D/8X2E+f9N2v9J4Z0LoMRyJria/13VKgZTlWhDYdXsu75AJSyzIR2urwhMZTphcnEdvZ0YmNw1YvUTK0s8ITGqdbsVDpwM6ITmgsc+ZypcM6IzqxMeLogqWDOis6oTHqVWM7Et3hlwpnSke04k9LqJQOSHRsIx2O6NhKOhrBsY10MKJjK+lYBMc20qGIjq2kIxEcW0lHIji2kQ5EdGwlHYfg2Eo6DsGxlXQcgmMb6TBExyke/Tr/6s9P90xHkQwuPRtfFTpJeoCCu1ZwojsoPbzfDDMdRSq49EwEd6L08H4zyHQUfsMJ7hTpAQruOsGdtnT0S0eRDA4i0mGIja2k4xAcW0nHITi2ko5DcGwnHYjY2Eo6EsGxlXQkgmM76VDExlbSsQiO7aSDERtbSUcjOLaTDkdsbCcdkNi4rGe+DpKO6OzgfCWG5Y5+Bysd0qrYhMepzvzSYzqoM/6U9CVQllmxXOmwjsS28r2wsdVf508HdiS2qXfEBqaX6Iqh3RMeT0ktzpVjuxEdD2tZliuGdq/lXVKodTmuGNq91ndLwKPL0LAQV4rs3pXeM4tcfQGaA/vO1d85TzD0PDPYgCH3MZMX1Pr/Q+MyJd9D23x4Qusg0+d/JX2n1lnxgObhtdzjXsu9mmfHF9qH1Xafm7Z7tc+RD81DarzTTePdmmfJh9bhrLzXmc/Z7d1xgsahrFiaiee1vsP0XSi2apGnnmnBuRTBwZDV/7tNPVd01Fu9uNPPFh3VBAdDJhY28XzRUUlwMGRqUVNniI4qUwv6aufAr03+RkieIzriphczfZboiBIcDEksZMN5oiNCcDAktYgtZ4qOUakF3O1ciP7EbzpXdCyXXry2s0XHUumlaztbcCzTsHCN54uOJRqWrfF8wXG6lkVrvYPoOFXLgrkHW2hZMPdgGw3L1bToDXeApZqCg5cnOBgkOBgkOBgkOBgkOBgkOBgkOBgmNgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgE/+AdbXVzHBsecDAAAAAElFTkSuQmCC","edgeH":"iVBORw0KGgoAAAANSUhEUgAAAoAAAAB4CAYAAABik0N+AAAEfElEQVR4nO3bbUpjaRRGUec/g4zFOTkFi0IKFFO59+Zjv5qzFjy/TPc1m9OQ0PjyAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA93Op3ezczMzGzOfAA0MzMzGzYfAM3MzMyGzQdAMzMzs2HzAdDMzMxs2HwANDMzMxu21X+EDAAAAAAAAAAAAAAAAAAAfPP6+vpuZmZmZnPmA6CZmZnZsPkAaGZmZjZsq/8PNAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwBSn0+l99e8wgc4NnRs6N3Ru6MxIDr+hc0Pnhs4NnRs6M5LDb+jc0Lmhc0Pnhs48jSPH/KjXTqBzQ+eGzg2dGzoz0t8D3XukR17n8L/SuaFzQ+eGzg2dGWvvoe59jaM/T+eGzg2dGzo3dGYkh9/QuaFzQ+eGzg2dGWvPwe75uaO/TOeGzg2dGzo3dGasexz+3X+pJ6RzQ+eGzg2dGzoz0tY3l62fOfx9dG7o3NC5oXNDZ8a65fAf9ks9IZ0bOjd0bujc0JmncPQbyTXfYIpn/HQ6N3Ru6NzQuaEzY/07tL3Hds3hP+L3+G10bujc0Lmhc0Nnxlp9dKufX1n9Plc/v7L6fa5+fmX1+1z9/Mrq97n6+ZXV73P18xnu6AG+vb29/2+PeN6z0Lmhc0Pnhs4NnRlt6yAvHfye/wAc/AedGzo3dG7o3NCZ0c4d55GjP3f8Dv47nRs6N3Ru6NzQGa48+kvfgDhP54bODZ0bOjd0ZiSH39C5oXND54bODZ0Z55ajd/z76dzQuaFzQ+eGzozk8Bs6N3Ru6NzQuaEzIzn8hs4NnRs6N3Ru6Myv9vlPz7f2+Z+79+Ff+3v8Fjo3dG7o3NC5oTMc4JtPQ+eGzg2dGzo3dGYkh9/QuaFzQ+eGzg2dGcnhN3Ru6NzQuaFzQ2fGcvQNnRs6N3Ru6NzQmZEcfkPnhs4NnRs6N3RmhHv9FdTWv3M6nRs6N3Ru6NzQmVG2/vT81m88/rT9g84NnRs6N3Ru6MwoRw/y6MHf+rxnoXND54bODZ0bOjPK6gNc/fzK6ve5+vmV1e9z9fMrq9/n6udXVr/P1c+vrH6fq5/PQEeP7uhxHvn3PvPx69zQuaFzQ+eGzoxz9NCuOcziGT+dzg2dGzo3dG7oDDtcOshrf8Z3Ojd0bujc0LmhM+NsfSPZ+pnj30fnhs4NnRs6N3RmpK3DvfXnfNC5oXND54bODZ0ZZ883lz0/d/yX6dzQuaFzQ+eGzoyz92D3vsbxn6dzQ+eGzg2dGzozksNv6NzQuaFzQ+eGzoxz5FCPvM7xf6VzQ+eGzg2dGzoz0pEDfdRrJ9C5oXND54bODZ1hg2Nu6NzQuaFzQ+eGzozk8Bs6N3Ru6NzQuaEzIzn8hs4NnRs6N3Ru6AwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAE/gDf19jZdSbgmMAAAAASUVORK5CYII=","edgeV":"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"},"easter":{"corner":"iVBORw0KGgoAAAANSUhEUgAAANwAAADcCAYAAAAbWs+BAAAEA0lEQVR4nO3YwY0dVwxEUeWfwcSinCYFG15oaQiG7X/5yHOA2nejiovuHz8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABgv+/v7z/qZ4A1/jqof5v6HWC0/+LIHB/8xv95aA4PPnxkjo/T6kNzdJxQH5fD44T6mBweZ9QH5Og4oz4cR8cZ9cE4Os6oD8XRcUJ9HA6PU+qjcHCcUR+Eo+OM+hAcHWfUB+DoOKMevqPjjHrwE1J3wBH10Cel7oID6pFPSt0Fy9UDn5i6E5aqhz05dTcsVI96cupuWKYe9AupO2KReswvpO6IJeohv5S6KxaoR/xS6q54XD3gF1N3xsPq8b6YujMeVQ/35dTd8aB6tC+n7o7H1IPdkLpDHlKPdUPqDnlEPdRNqbvkAfVIN6XukuHqgW5M3SmD1ePcmLpTBqvHuTF1pwxVD3Nz6m4ZqB7l5tTdMlA9ys2pu2WgepSbU3fLMPUgL6TumEHqMV5I3TGD1GO8kLpjhqiHeCl11wxQj/BS6q4ZoB7hpdRdM0A9wkupu2aAeoSXUndNrB7gxdSdE6rHdzF154Tq8V1M3TmhenwXU3dOqB7fxdSdE6rHdzF154Tq8V1M3TmReniXU3dP4Ff5X19f8qE4uMMcW3d0dfcEHJyD44McnIPjg3zDNcfm4I6q/9RdTt09gXp0l1N3T6Ae3eXU3ROoR3c5dfcE6tFdTt09gXp0l1N3T6Ae3eXU3ROoR3c5dfcE6tFdTt09gXp0l1N3T6Ae3eXU3ROoR3c5dfcE6tFdTt09gXp0l1N3T6Ae3eXU3ROph3cxdeeE6vFdTN05oXp8F1N3Tqge38XUnRP63Th+/vwp/zAOjr/l2D5/dHXnhBycg+PDHNznDq7umgHqnwiXUnfNAPUIL6XumgHqEV5K3TUD1CO8lLprhqiHeCF1xwxSj/FC6o4ZpB7jhdQdM0w9yM2pu2WgepSbU3fLQPUoN6fuloHqUW5O3S1D1cPcmLpTBqvHuTF1pwxWj3Nj6k4Zrh7optRd8oB6pJtSd8kj6qFuSN0hD6nHuiF1hzymHuzLqbvjQfVoX07dHY+qh/ti6s54WD3eF1N3xuPqAb+UuisWqEf8UuquWKIe8gupO2KReswvpO6IZepBT07dDQvVo56cuhuWqoc9MXUnLFcPfFLqLjigHvmk1F1wRD30Cak74Jh68I6Nc+rhOzbOqQ/AsXFOfQiOjXPqg3BsnFIfhYPjpPo4HBrn1Ifi2DinPhjHxjn14Tg2zqkPyLFxUn1MDo2T6uNyaJxTH5pj4yxHBgGHBhFHBoM4KAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC46U8u5rcovFpCFQAAAABJRU5ErkJggg==","edgeH":"iVBORw0KGgoAAAANSUhEUgAAAoAAAAB4CAYAAABik0N+AAADw0lEQVR4nO3bUUojURRFUec/gxpLzSlTiDS0+CGi3Zpd6FkLzn/cXOEF8ekJAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHu44jruZmZmZ7cwD0MzMzGxsHoBmZmZmY/MANDMzMxubB6CZmZnZ2DwAzczMzMZ29T8hAwAAAAAAAAAAAAAAAAAAb5zneTczMzOznXkAmpmZmY3NA9DMzMxsbFf/BRoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4Oe73W73qz/DAp0bOjd0bujc0JkJfw79o139GX8DnRs6N3Ru6NzQmSmfOXi/AF+nc0Pnhs4NnRs6M+d/jt7x/zudGzo3dG7o3NCZOV85esf/eTo3dG7o3NC5oTNzvuPoHf/HdG7o3NC5oXNDZ+Z859E7/vfp3NC5oXND54bOzHnE0Tv+t3Ru6NzQuaFzQ2cmOfyGzg2dGzo3dG7ozJxHHr3jf6VzQ+eGzg2dGzozyeE3dG7o3NC5oXNDZ+YUR+/4da7o3NC5oXNDZyY5/IbODZ0bOjd0bujMnPLol49f54bODZ0bOjd0ZpLDb+jc0Lmhc0Pnhs5McvgNnRs6N3Ru6NzQmUkOv6FzQ+eGzg2dGzozyeE3dG7o3NC5oXNDZ+ZccfSLx69zQ+eGzg2dGzozyeE3dG7o3NC5oXNDZyYdx3G/alf/7CWdGzo3dG7o3NCZSb75NHRu6NzQuaFzQ2cmOfyGzg2dGzo3dG7ozCSH39C5oXND54bODZ2Z5PAbOjd0bujc0LmhM5McfkPnhs4NnRs6N3RmksNv6NzQuaFzQ+eGzsxy9A2dGzo3dG7o3NCZSS/HeJ7nw7d8+Do3dG7o3NC5oTOTfPNp6NzQuaFzQ+eGzkxy+A2dGzo3dG7o3NCZSQ6/oXND54bODZ0bOjPL0Td0bujc0Lmhc0NnJjn8hs4NnRs6N3Ru6MwsR9/QuaFzQ+eGzg2dmeTwGzo3dG7o3NC5oTOzHH1D54bODZ0bOjd0ZpLDb+jc0Lmhc0Pnhs7McvQNnRs6N3Ru6NzQmVmOvqFzQ+eGzg2dGzozy9E3dG7o3NC5oXNDZ2Y5+obODZ0bOjd0bujMLEff0Lmhc0Pnhs4NnZnm4Bs6N3Ru6NzQuaEz/P1FuPozLNC5oXND54bODZ0BAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJjxDFcnpzl1zwqjAAAAAElFTkSuQmCC","edgeV":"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"},"halloween":{"corner":"iVBORw0KGgoAAAANSUhEUgAAANwAAADcCAYAAAAbWs+BAAADpUlEQVR4nO3WUU4bQRBFUfa/A9bCWlgL+SGRZYxxzHS9rqlzJH8GdbrfleblBQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAg4fX19ePylz4PnNZ1bIKDBW6FJjhY4F5sgoMDiQ0K/BSa2OAgQoMiYoMCPiGhiNCgiNiggE9IKCI0KCI2KOATEooIDYqIDQr4hIQiQoMiYoMCPiGhiNCgkNjgAO/v7x+P/L6L7ZF/m/4/QsyjgT0S3LN/K30HsMyzUawMToCcylEhVAUnPtr5O9i3t7clIVQFd3n+9J3CF9djvfx1Cu7e2dN3DDc/G88anPCI+e1oOwcnPMocPdrOwQmPZVaPtnNwwuNQlaPtHJzo+JXUaDsHJzyessNoOwcnOh6y22g7Byc87tp5tJ2DEx1fdBht5+BExz9HjkpwouOOowclONHxjRVjEpzouGHVkAQnOq6sHJHgRMeF1QMSnOj4VDEewYmOT4ITHEWqhiM40Y1XORrBiW606sEITnSjCW6fswvu5BJjEZzoxhLcXmcX3ImlhiI40Y0kuP3OLriTSo5EcKIbJz0SwQlujPRABCe6UdLjEJzgRkmPQ3CCGyM9DMGJbpT0KAQnuFHSoxCc4MZID0JwohslPQbBCW6U9BgEJ7hR0mMQnOBGSY9BcIIbJT0GwQlujPQQBCe6UdIjEJzgRkmPQHCCGyU9AsEJbpT0CAQnuFHSIxCc4EZJj0BwghslPQLBCW6U9AgEJ7hx0kMQnNhGSY9BcIIbJT0GwQlulPQYBCe4UdJjEJzgRkmPQXCCGyc9CMGJbZT0KAQnuFHSoxCc4MZJD0NwYhslPQ7BCW6U9DgEJ7hx0gMRnNhGSY9EcIIbR3D7nV1sJya4/c4uuJMT3F5nF9vJCW6vswtuAMHtc3axDSC4fc4uuCEEt8fZxTaI4PJnF9swgts3uPQ2WEBwgqOY4PYLLr0JFhPcPsGlt0ARweWDS2+AYoLLBZd+e0IEVx9c+s0JE1xdcOm3ZhNdRts5uPQbs5kOo+0aXPpt2dTOo+0aXPpNaWC30XYMLv2GNLPDaLsGl347GhOc0CgmOLERIDihESA4oREwMbj0ncPL/462Y3DpO4Yvrkd7ZAwVwd06f/pO4SFHh1AVnMhor0Nw6TuCZXYILn0HEPNsdAKDAgICAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgDP4A5zUgcNoW2yeAAAAAElFTkSuQmCC","edgeH":"iVBORw0KGgoAAAANSUhEUgAAAoAAAAB4CAYAAABik0N+AAAD3klEQVR4nO3bUWrbUBRF0cx/BhqLxuKxuPTD1LQmcet6P0V3LTg/JQVrcwtKQj8+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4O22bbuamZmZ2Zx5ATQzMzMbNi+AZmZmZsPmBdDMzMxs2LwAmpmZmQ2bF0AzMzOzYVv9n5ABAAAAAAAAAAAAAAAAAIA/7Pt+NTMzM7M58wJoZmZmNmxeAM3MzMyGbfVvoAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAzm/btuvPrf4cZ6dzQ+eGzg2dGzozzu3oHf576dzQuaFzQ+eGzozj4Bs6N3Ru6NzQuaEzo/hup6FzQ+eGzg2dGzozjqNv6NzQuaFzQ+eGzozj4Bs6N3Ru6NzQuaEzo/hup6FzQ+eGzg2dGzozwuVyud7vdvT3f7b6M56Bzg2dGzo3dG7ozAi/H/qjw//qa1Y/w3egc0Pnhs4NnRs6M8rtaPd9f+nw7//+6mc6Ip0bOjd0bujc0JlRPjvcVw/fP4BfdG7o3NC5oXNDZ8Z59nBfPfzpx69zQ+eGzg2dGzozzt8e7quHP/X4dW7o3NC5oXNDZ8b518N99fCnHb/ODZ0bOjd0bujMOJ8dZXH4U45f54bODZ0bOjd0ZpyvDrI6/LMfv84NnRs6N3Ru6MxIDr+hc0Pnhs4NnRs6M84zx1ge/lmPX+eGzg2dGzo3dGYkh9/QuaFzQ+eGzg2dGefZQ6wP/2zHr3ND54bODZ0bOjOSw2/o3NC5oXND54bOjOTwGzo3dG7o3NC5oTMjOfyGzg2dGzo3dG7ozEgOv6FzQ+eGzg2dGzozksNv6NzQuaFzQ+eGzozk8Bs6N3Ru6NzQuaEzIzn8hs4NnRs6N3Ru6MxIDr+hc0Pnhs4NnRs6M9YRD391k3fQuaFzQ+eGzg2dGcnhN3Ru6NzQuaFzQ2fGOtLhr27xTjo3dG7o3NC5oTMjOfyGzg2dGzo3dG7ozFhHOPzVDQo6N3Ru6NzQuaEzY608/NXPXtK5oXND54bODZ0Za8Xhr37mFXRu6NzQuaFzQ2fGKg9/9bOupHND54bODZ0bOjNWcfirn/EIdG7o3NC5oXNDZ0Z7x+GvfqYj0rmhc0Pnhs4NnRntfxz+6mf4DnRu6NzQuaFzQ2d48KPxR4e/+jOegc4NnRs6N3Ru6AwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABzXDztXvI48YsHmAAAAAElFTkSuQmCC","edgeV":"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"},"thanksgiving":{"corner":"iVBORw0KGgoAAAANSUhEUgAAANwAAADcCAYAAAAbWs+BAAADR0lEQVR4nO3VW27bUBBEQe9/B1qc1pIA+YuRh2CT06PbVQD/iSEP+uMDAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOBKz+fzxytP+j3hbb0amfDgG74TmvDgRVeGJjr4i7tCEx18MhGb6Kg3GZroqJaKTXDUScYmOqqkQxMcNdKRiY4a6bgER410WKKjRiqkx+Px6xEcNdKxvRJd+kZwiS2xWTmOl4pNcNTZFpvgOFYytq+um+B4SxtjExxHSsf2nXUTHW9nY2yC40jp2K5YN8HxFtKhXbVugmO9dGhXrpvgWC8d2pXrJjhWS4d29boJjrXSkd2xboJjrXRod6yb4FgpHdld6yY41klHdue6CY510pHduW6CY5V0ZHevm+BYIx3YxLoJjjXSkU2sm+BYIR3Y1LoJjhXSkU2tm+CISwc2uW6CIy4d2eS6CY6odGDT6yY4otKRWTdqpAOzblRJRza9boIjJh1YYt0ER0w6ssS6CY6IdGCpdRMcEenIrBs10oFZN6qkI0utm+AYlw4suW6CY1w6suS6CY5R6cCsG1XSkVk3qqQjS66b4BiVjiy9boJjVDoy60aNdGTWjSrpyNLrJjhGpUNLr5vgGJOOzLpRJR2adaNKOrT0ugmOMenQrBtV0qFZN6qkY0uvm+AYkw7NulElHZt1o8rG2ATHkdKxWTeqbIxNcBxrY3DT75D+BhTZFpt141jWTXAM2habdeNo24KzbhxtU2yC42jWDQZtik1wHG9TcGLjeFtiExwVtgQnNo63JTbBUWFLcGKjwobYBEeNDcGJjRrp2ARHlXRwYqNGOjbBUSUdnNioYt1gkHWDQdYNBlk3GGTdYJB1g0Gnr1v6vvAb6waDrBsMOnXd0neFP7JuMMi6waDT1i19T/gn6waDrBsMOmXd0neEl5wQXPqG8LKrf37rBv8xFYbY4I2DS98NviQdjtioko5HbFRJByQ26qRDEhtV0jGJjSrpoMRGnXRYYqNKOi6xUScdmdiokg5NbNQRGwwSGwwTGgwTGwwTGgwTGgQIDQJEBgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcL2fVSHITstB000AAAAASUVORK5CYII=","edgeH":"iVBORw0KGgoAAAANSUhEUgAAAoAAAAB4CAYAAABik0N+AAAD6ElEQVR4nO3by20bURBFQeWfwcTCWBgLvTUgypyfz5DqKuBuDC3Eg17wQfDXFwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPx3y7I8zMzMzGzOfAE0MzMzGzZfAM3MzMyGzRdAMzMzs2HzBdDMzMxs2HwBNDMzMxu2q/8TMgAAAAAAAAAAAAAAAAAA8M3tdnuYmZmZ2Zz5AmhmZmY2bL4AmpmZmQ3b1X+BBgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4fe73++PZrv69fhudGzo3dG7o3NCZcX46esd/Lp0bOjd0bujc0JlRXh284z+Hzg2dGzo3dG7ozDhbjt7h76dzQ+eGzg2dGzozztpjX5bF4R+gc0Pnhs4NnRs6M86Wo//78B3/Njo3dG7o3NC5oTPjrD16h3+Mzg2dGzo3dG7ozEhHjt7hr6dzQ+eGzg2dGzozztZXz7N/v/ozfAKdGzo3dG7o3NCZcbYevcPfR+eGzg2dGzo3dGakM149Dv81nRs6N3Ru6NzQmXHOevU4/H/TuaFzQ+eGzg2dGWfL0Tv8/XRu6NzQuaFzQ2dGOvPoHf7PdG7o3NC5oXNDZ8Y5+9Xj8J/TuaFzQ+eGzg2dGcnRN3Ru6NzQuaFzQ2fG2fPqefUzV3+md6RzQ+eGzg2dGzoz0tajd/j76NzQuaFzQ+eGzoy09fDX/NzVn+kd6dzQuaFzQ+eGzoyz9ei9evbRuaFzQ+eGzg2dGcnhN3Ru6NzQuaFzQ2dGOvvoHf5zOjd0bujc0LmhM+OsPfoth3/1Z3pHOjd0bujc0LmhMyOdffQO/zmdGzo3dG7o3NCZkbYc/tqfvfozvSOdGzo3dG7o3NCZkdYevVfPMTo3dG7o3NC5oTPjePU0dG7o3NC5oXNDZ0Zae/RePcfo3NC5oXND54bOjOTV09C5oXND54bODZ0Zac3Re/Ucp3ND54bODZ0bOjPSWYd/9ed4dzo3dG7o3NC5oTMjefU0dG7o3NC5oXNDZ0Z6dfiO/hw6N3Ru6NzQuaEzIx199Vz9+38KnRs6N3Ru6NzQmZHWvGwc/nE6N3Ru6NzQuaEzIzn6hs4NnRs6N3Ru6MxYjr6hc0Pnhs4NnRs6M5Kjb+jc0Lmhc0Pnhs6M5OgbOjd0bujc0LmhM2M5+IbODZ0bOjd0bujMWI6+oXND54bODZ0bOgMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPDx/gBHlrmTBNISDAAAAABJRU5ErkJggg==","edgeV":"iVBORw0KGgoAAAANSUhEUgAAAHgAAAKACAYAAABXOryPAAAJ30lEQVR4nO3dQYrzOhAAYd3/Bj7LnGXOMo8H/iExNpYchVZXV0F2XrT5aONsrNa+1LZtf2e/q+t/fn7+/v2+NZNNTGB4AsMTGJ7A8ASGJzA8geEJDE9geALDExiewPAEhicwPIHhCQxPYHgCwxMYnsDwBIYnMDyB4QkMT2B4AsMTGJ7A8ASGJzA8geEJDE9geALDExiewPAEhicwPIHhCQxPYHgCwxMYnsDwBIYnMDyB4QkMT2B41YB/f3//zn7Rc32tSsBXuGjkCsB3sGhkOvAIrsDJgHtR/79fgfeyAI/gvgLjkInAI49kgQ+RgM9wBV4ceHR78S9aJOBPH80Cw4BL/FWiAM/aXoEXBB7BFRgOfIcr8GLAs7dX4MTA5XBbcuAn23t3TfQ9Ta8KcM/2CpwcuOe66HuaXlZgt7czgQV+KxtwL67AeysAu70DkYHLb28rANx7bdS9fD0qsNu7lw3Y7R2MCOz2vkQFdnv3aMBu76GqwBGzh0QCdntPogGLe4gC7KP5Igqwb80XVQKOmDe8bMDtIXLUrOFVAI6ac4nowFEzLlNG4Fb1izlPygrcKn7z6kmZga0jgeEJDE9geALDExiewPAEhicwPIHhCQxPYHgCwxMYnsDwBIYnMDyB4QkMT2B4AsMTGJ7A8ASGJzA8geEJDE9geALDExiewPAEhicwPIHhCQxPYHgCwxMYnsDwBIYnMDyB4QkMT2B4AsMTGJ7A8ASGJzC8asDlvhJfCbjkOQ8VgEuf0kIHLn/GEhm4F3V7OdQyeubpUYFHcLfDqaXRs0+NCDzySBb4EAn4DFfgxYFHtxf/okUC/vTRLDAMuMRfJQrwrO0VeEHgEVyB4cB3uAIvBjx7ewVODFwOtyUHfrK9d9dE39P0qgD3bK/AyYF7rou+p+llBXZ7OxNY4LeyAffiCry3ArDbOxAZuPz2tgLAvddG3cvXowK7vXvZgN3ewYjAbu9LVGC3d48G7PYeqgocMXtIJGC39yQasLiHKMA+mi+iAPvWfFEl4Ih5w8sG3B4iR80aXgXgqDmXiA4cNeMyZQRuVb+Y86SswK3iN6+elBnYOhIYnsDwBIYnMDyB4QkMT2B4AsMTGJ7A8ASGJzA8geEJDE9geALDExiewPAEhicwPIHhCQxPYHgCwxMYnsDwBIYnMDyB4QkMT2B4AsMTGJ7A8ASGJzA8geEJDE9geALDExiewPAEhicwPIHhCQxPYHgCw6sGXO4r8ZWAS57zUAG49CktdODyZyyRgXtRt5dDLaNnnh4VeAR3O5xaGj371IjAI49kgQ+RgM9wBV4ceHR78S9aJOBPH80Cw4BL/FWiAM/aXoEXBB7BFRgOfIcr8GLAs7dX4MTA5XBbcuAn23t3TfQ9Ta8KcM/2CpwcuOe66HuaXlZgt7czgQV+KxtwL67AeysAu70DkYHLb28rANx7bdS9fD0qsNu7lw3Y7R2MCOz2vkQFdnv3aMBu76GqwBGzh0QCdntPogGLe4gC7KP5Igqwb80XVQKOmDe8bMDtIXLUrOFVAI6ac4nowFEzLlNG4Fb1izlPygrcKn7z6kmZga0jgeEJDE9geALDExiewPAEhicwPIHhCQxPYHgCwxMYnsDwBIYnMDyB4QkMT2B4AsMTGJ7A8ASGJzA8geEJDE9geALDExiewPAEhicwPIHhCQxPYHgCwxMYnsDwBIYnMDyB4QkMT2B4AsMTGJ7A8ASGJzC8asDlvhJfCbjkOQ8VgEuf0kIHLn/GEhm4F3V7OdQyeubpUYFHcLfDqaXRs0+NCDzySBb4EAn4DFfgxYFHtxf/okUC/vTRLDAMuMRfJQrwrO0VeEHgEVyB4cB3uAIvBjx7ewVODFwOtyUHfrK9d9dE39P0qgD3bK/AyYF7rou+p+llBXZ7OxNY4LeyAffiCry3ArDbOxAZuPz2tgLAvddG3cvXowK7vXvZgN3ewYjAbu9LVGC3d48G7PYeqgocMXtIJGC39yQasLiHKMA+mi+iAPvWfFEl4Ih5w8sG3B4iR80aXgXgqDmXiA4cNeMyZQRuVb+Y86SswK3iN6+elBnYOhIYnsDwBIYnMDyB4QkMT2B4AsMTGJ7A8ASGJzA8geEJDE9geALDExiewPAEhicwPIHhCQxPYHgCwxMYnsDwBIYnMDyB4QkMT2B4AsMTGJ7A8ASGJzA8geEJDE9geALDExiewPAEhicwPIHhCQxPYHgCw6sGXO4r8ZWAS57zUAG49CktdODyZyyRgXtRt5dDLaNnnh4VeAR3O5xaGj371IjAI49kgQ+RgM9wBV4ceHR78S9aJOBPH80Cw4BL/FWiAM/aXoEXBB7BFRgOfIcr8GLAs7dX4MTA5XBbcuAn23t3TfQ9Ta8KcM/2CpwcuOe66HuaXlZgt7czgQV+KxtwL67AeysAu70DkYHLb28rANx7bdS9fD0qsNu7lw3Y7R2MCOz2vkQFdnv3aMBu76GqwBGzh0QCdntPogGLe4gC7KP5Igqwb80XVQKOmDe8bMDtIXLUrOFVAI6ac4nowFEzLlNG4Fb1izlPygrcKn7z6kmZga0jgeEJDE9geALDExiewPAEhicwPIHhCQxPYHgCwxMYnsDwBIYnMDyB4QkMT2B4AsMTGJ7A8ASGJzA8geEJDE9geALDExiewPAEhicwPIHhCQxPYHgCwxMYnsDwBIYnMDyB4QkMT2B4AsMTGJ7A8ASGJzC8asDlvhJfCbjkOQ8VgEuf0kIHLn/GEhm4F3V7OdQyeubpUYFHcLfDqaXRs0+NCDzySBb4EAn4DFfgxYFHtxf/okUC/vTRLDAMuMRfJQrwrO0VeEHgEVyB4cB3uAIvBjx7ewVODFwOtyUHfrK9d9dE39P0qgD3bK/AyYF7rou+p+llBXZ7OxNY4LeyAffiCry3ArDbOxAZuPz2tgLAvddG3cvXowK7vXvZgN3ewYjAbu9LVGC3d48G7PYeqgocMXtIJGC39yQasLiHKMA+mi+iAPvWfFEl4Ih5w8sG3B4iR80aXgXgqDmXiA4cNeMyZQRuVb+Y86SswK3iN6+elBnYOhIYnsDwBIYnMDyB4QkMT2B4AsMTGJ7A8ASGJzA8geEJDE9geALDExiewPAEhicwPIHhCQxPYHgCwxMYnsDwBIYnMDyB4QkMT2B4AsMTGJ7A8ASGJzA8geEJDE9geALDExiewPAEhicwPIHhCQxPYHgCwxMYnsDwBIYnMDyB4QkMT2B4AsMTGJ7A8ASGJzA8geEJDE9geALDExiewPAEhicwPIHhCQxPYHgCwxMYnsDwBIYnMDyB4QkMT2B4AsMTGJ7A8ASGJzA8geEJDE9geALDExiewPAEhicwPIHhCQxPYHgCwxMYnsBr9B835LmT+LvI2gAAAABJRU5ErkJggg=="}};

var MEAT_SHEET_COPIES = 4;
var MEAT_RULE_TEXT = "Pick 2 meats. Please choose 2 different ones.";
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

function pantryRuleText() {
  return typeof MEAT_RULE_TEXT === "string" && MEAT_RULE_TEXT ? MEAT_RULE_TEXT : "Pick 2 meats. Please choose 2 different ones.";
}

function pantrySheetLines(lines) {
  var next = (lines || []).slice();
  var rule = pantryRuleText();
  if (next.indexOf(rule) === -1) next.splice(Math.min(2, next.length), 0, rule);
  return next;
}

function pantryStyleLine(paragraph, line, index) {
  if (!paragraph) return;
  var size = 16;
  if (index === 0) size = 32;
  else if (index === 1) size = 28;
  else if (line === pantryRuleText()) size = 26;
  else if (line === "While supplies last") size = 16;
  else if (line) size = 24;
  if (paragraph.setFontSize) paragraph.setFontSize(size);
  if (paragraph.setBold && (index === 0 || index === 1 || line === pantryRuleText())) paragraph.setBold(true);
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
  pantrySheetLines(lines).forEach(function (line, index) {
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

