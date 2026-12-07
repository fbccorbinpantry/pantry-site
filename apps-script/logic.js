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

if (typeof module !== "undefined" && module.exports) module.exports = PantryDash;
