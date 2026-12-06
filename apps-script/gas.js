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
    sendReadyEmail: pantrySendReadyEmail,
    readLinks: pantryReadLinks,
    readRemoved: pantryReadRemoved,
    writeLink: pantryWriteLink,
    moveLink: pantryMoveLink,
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
    leaders: 1,
    links_state: 1,
    links_save: 1,
    links_remove: 1,
    links_undo: 1,
    links_draft: 1,
    recipe_link: 1,
    recipes_draft: 1,
    recipes_save: 1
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
  if (!pantryDashAction(params)) return null;
  return ContentService.createTextOutput(JSON.stringify(pantryHandle(params, pantryDeps())))
    .setMimeType(ContentService.MimeType.JSON);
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

function pantryMoveLink(id, remove) {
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
  pantryHelpBook().getSheetByName("Change log").appendRow([when, action, String(name).replace(/^'/, "")]);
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
  var model = PropertiesService.getScriptProperties().getProperty("GEMINI_MODEL") || "gemini-2.0-flash";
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
  var model = PropertiesService.getScriptProperties().getProperty("GEMINI_MODEL") || "gemini-2.0-flash";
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
  var folderId = PropertiesService.getScriptProperties().getProperty("PENDING_FOLDER_ID");
  var folder = DriveApp.getFolderById(folderId);
  var safe = String(title || "Recipe").replace(/[\\\/:*?"<>|]/g, "").slice(0, 80) || "Recipe";
  var file = folder.createFile(safe + ".md", markdown, MimeType.PLAIN_TEXT);
  return file.getUrl();
}

