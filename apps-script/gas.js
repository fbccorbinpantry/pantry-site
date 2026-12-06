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
      return Utilities.formatDate(new Date(), "America/New_York", "MMMM d, yyyy");
    },
    readSetting: pantryReadSetting,
    readSaved: pantryReadSaved,
    addSaved: pantryAddSaved,
    readToday: pantryReadToday,
    writeToday: pantryWriteToday,
    setOut: pantrySetOut,
    signupTabs: pantrySignupTabs,
    writeDoc: pantryWriteDoc,
    sendReadyEmail: pantrySendReadyEmail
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

function pantrySignupTabs() {
  var id = PropertiesService.getScriptProperties().getProperty("SIGNUP_SHEET_ID");
  if (!id) return [];
  return SpreadsheetApp.openById(id).getSheets().map(function (sheet) { return sheet.getName(); });
}

function pantryArtBlob(season) {
  var data = PANTRY_ART[season] || PANTRY_ART.spring;
  return Utilities.newBlob(Utilities.base64Decode(data), "image/png", "corner.png");
}

function pantryWriteDoc(lines, season) {
  var folderId = PropertiesService.getScriptProperties().getProperty("MEATS_FOLDER_ID");
  var doc = DocumentApp.create("Today's Meats");
  var body = doc.getBody();
  body.clear();
  lines.forEach(function (line, index) {
    var paragraph = body.appendParagraph(line);
    if (index === 0) paragraph.setHeading(DocumentApp.ParagraphHeading.HEADING1);
  });
  var header = doc.addHeader();
  var table = header.appendTable([["", ""]]);
  table.getCell(0, 0).appendImage(pantryArtBlob(season)).setWidth(36).setHeight(36);
  table.getCell(0, 1).appendImage(pantryArtBlob(season)).setWidth(36).setHeight(36);
  table.setBorderWidth(0);
  doc.saveAndClose();
  var file = DriveApp.getFileById(doc.getId());
  if (folderId) file.moveTo(DriveApp.getFolderById(folderId));
  var url = doc.getUrl();
  pantryWriteSetting("meats_doc_url", url);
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
    leaders: 1
  };
  return params && known[params.action] === 1;
}

function pantryHookGet(e) {
  var params = (e && e.parameter) || {};
  if (params.action !== "meats_public") return null;
  return ContentService.createTextOutput(JSON.stringify(pantryPublicMeats(pantryDeps())))
    .setMimeType(ContentService.MimeType.JSON);
}

function pantryHookPost(e) {
  var params = (e && e.parameter) || {};
  if (!pantryDashAction(params)) return null;
  return ContentService.createTextOutput(JSON.stringify(pantryHandle(params, pantryDeps())))
    .setMimeType(ContentService.MimeType.JSON);
}

function pantrySendReadyEmail(address, docUrl) {
  if (!address) return;
  MailApp.sendEmail(address, "Meats are ready", "The meats list is ready to print.\n" + docUrl);
}

