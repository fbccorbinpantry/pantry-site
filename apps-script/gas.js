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

