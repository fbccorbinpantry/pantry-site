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

  function windowOpen(parts, closeMinutes, closedDays) {
    if (!parts || parts.weekday !== 4) return false;
    if (isFifthThursday(parts)) return false;
    var ymd = parts.year + "-" + (parts.month < 10 ? "0" : "") + parts.month + "-" + (parts.day < 10 ? "0" : "") + parts.day;
    if (closedDays && closedDays.indexOf(ymd) !== -1) return false;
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

  function looksLikePantry(text) {
    var value = String(text || "").toLowerCase();
    var hits = 0;
    ["food pantry", "food bank", "free groceries", "food distribution", "client choice pantry"].forEach(function (phrase) {
      if (value.indexOf(phrase) !== -1) hits += 1;
    });
    return hits > 0;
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
    lockState: lockState,
    docLines: docLines,
    countRecentTabs: countRecentTabs,
    looksLikePantry: looksLikePantry
  };
})();

if (typeof module !== "undefined" && module.exports) module.exports = PantryDash;
