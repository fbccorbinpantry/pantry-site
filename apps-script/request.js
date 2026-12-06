/* Request routing. Depends on PantryDash. Still no live Google calls. */

function pantryFail(message) {
  return { ok: false, error: message || "Try again." };
}

function pantryCheckCode(body, deps) {
  var cache = deps.cache;
  if (cache.get("vol_lock") === "1") {
    return pantryFail("Too many tries. Please wait 10 minutes.");
  }
  var stored = deps.readSetting("volunteer_code");
  if (!PantryDash.codesMatch(body.volunteer_code, stored)) {
    var fails = Number(cache.get("vol_fails") || "0") + 1;
    cache.put("vol_fails", String(fails), 900);
    if (PantryDash.lockState(fails, 5).locked) cache.put("vol_lock", "1", 600);
    return pantryFail("That code is not right.");
  }
  cache.put("vol_fails", "0", 60);
  return { ok: true };
}

function pantryPublicMeats(deps) {
  var parts = deps.nowParts();
  var open = PantryDash.windowOpen(parts, deps.closeMinutes || 14 * 60, deps.closedDays || []);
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
  var gate = pantryCheckCode(data, deps);
  if (!gate.ok) return gate;
  if (data.action === "check") return { ok: true };
  if (data.action === "week_count") {
    return { ok: true, count: PantryDash.countRecentTabs(deps.signupTabs(), deps.todayYmd(), 7) };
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
  if (data.action === "meats_out") {
    deps.setOut(PantryDash.sheetSafe(PantryDash.titleCase(data.meat)), data.undo === "yes");
    return { ok: true, today: deps.readToday() };
  }
  return pantryFail("Unknown request.");
}
