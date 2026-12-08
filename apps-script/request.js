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
