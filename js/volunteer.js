/* Volunteer dashboard. The code is checked on the server every time. */
(function () {
  var KEY = "pantryVolunteerCode";
  var gate = document.getElementById("code-gate");
  var dash = document.getElementById("dash");
  var form = document.getElementById("code-form");
  var error = document.getElementById("code-error");
  if (!gate || !dash || !form) return;

  var saved = [];
  var today = [];
  var pendingConfirm = "";

  function code() {
    try {
      var saved = localStorage.getItem(KEY);
      if (saved) return saved;
    } catch (err) { /* try this tab */ }
    try { return sessionStorage.getItem(KEY) || ""; } catch (err) { return ""; }
  }

  function setCode(value) {
    try { localStorage.setItem(KEY, value); } catch (err) { /* this tab can still keep it */ }
    try { sessionStorage.setItem(KEY, value); } catch (err) { /* the other copy is enough */ }
  }

  function clearCode() {
    try { localStorage.removeItem(KEY); } catch (err) { /* nothing stored */ }
    try { sessionStorage.removeItem(KEY); } catch (err) { /* nothing stored */ }
  }

  function post(action, extra) {
    var body = new URLSearchParams();
    body.set("action", action);
    body.set("volunteer_code", code());
    body.set("device_id", window.pantryDeviceId ? pantryDeviceId() : "");
    var honey = document.getElementById("website");
    var meatHoney = document.getElementById("meat-website");
    body.set("website", (honey && honey.value) || (meatHoney && meatHoney.value) || "");
    Object.keys(extra || {}).forEach(function (key) { body.set(key, extra[key]); });
    return fetch(PANTRY_API, { method: "POST", body: body }).then(function (response) { return response.json(); });
  }

  function showError(message) {
    error.hidden = false;
    error.textContent = message;
  }

  function openDash() {
    gate.hidden = true;
    dash.hidden = false;
    post("week_count").then(function (data) {
      var line = document.getElementById("week-count");
      if (data && data.ok) line.textContent = "Online sign-ups this week: " + data.count;
    }).catch(function () {});
    post("leaders").then(function (data) {
      var tile = document.getElementById("leaders-tile");
      if (data && data.ok && data.signupSheetUrl) tile.href = data.signupSheetUrl;
    }).catch(function () {});
    loadMeats();
  }

  function loadMeats() {
    return post("meats_state").then(function (data) {
      if (!data || !data.ok) return;
      saved = Array.isArray(data.saved) ? data.saved : [];
      today = Array.isArray(data.today) ? data.today : [];
      paintSaved();
      paintToday();
      syncPrintOffice();
    });
  }

  function paintSaved() {
    var box = document.getElementById("today-list");
    var chosen = {};
    box.querySelectorAll("input[type=checkbox]:checked").forEach(function (input) { chosen[input.value] = true; });
    today.forEach(function (item) { chosen[item.name] = true; });
    box.textContent = "";
    saved.forEach(function (name) {
      var rowWrap = document.createElement("div");
      rowWrap.className = "meat-choice";
      var label = document.createElement("label");
      var input = document.createElement("input");
      input.type = "checkbox";
      input.value = name;
      input.checked = !!chosen[name];
      label.appendChild(input);
      label.appendChild(document.createTextNode(" " + name));
      var out = document.createElement("button");
      out.type = "button";
      out.className = "button button-secondary";
      var row = today.filter(function (item) { return item.name === name; })[0];
      out.textContent = row && row.out ? "Undo" : "Out";
      out.addEventListener("click", function () {
        var markingOut = !(row && row.out);
        post("meats_out", { meat: name, undo: row && row.out ? "yes" : "no" }).then(function (data) {
          if (!data || !data.ok) return;
          if (markingOut) announce(name + " marked out.", name);
          loadMeats();
        });
      });
      rowWrap.appendChild(label);
      rowWrap.appendChild(out);
      if (outMessage && outMessage.name === name) {
        var note = document.createElement("p");
        note.className = "meat-note";
        note.textContent = outMessage.text;
        rowWrap.appendChild(note);
      }
      box.appendChild(rowWrap);
    });
  }

  function paintToday() {
    var list = document.getElementById("meat-suggestions");
    list.textContent = "";
    saved.forEach(function (name) {
      var option = document.createElement("option");
      option.value = name;
      list.appendChild(option);
    });
  }

  var PRINT_QUERY = "(hover: hover) and (pointer: fine) and (min-width: 900px)";

  function syncPrintOffice() {
    var desk = window.matchMedia ? window.matchMedia(PRINT_QUERY).matches : false;
    var nodes = document.querySelectorAll(".print-office");
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].setAttribute("data-print-office", desk ? "desk" : "phone");
    }
  }

  syncPrintOffice();
  if (window.matchMedia) {
    var printMedia = window.matchMedia(PRINT_QUERY);
    if (printMedia.addEventListener) printMedia.addEventListener("change", syncPrintOffice);
    else if (printMedia.addListener) printMedia.addListener(syncPrintOffice);
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    error.hidden = true;
    setCode(document.getElementById("volunteer-code").value);
    post("check").then(function (data) {
      if (data && data.ok) openDash();
      else {
        clearCode();
        showError((data && data.error) || "That code is not right.");
      }
    }).catch(function () {
      showError("The volunteer tools are not ready yet. A leader still needs to update the form script.");
    });
  });

  document.getElementById("sign-out").addEventListener("click", function () {
    clearCode();
    dash.hidden = true;
    gate.hidden = false;
    form.reset();
  });

  document.getElementById("new-meat").addEventListener("input", function () {
    var value = this.value.trim();
    if (value.length < 2) return;
    post("meats_suggest", { meat: value }).then(function (data) {
      var note = document.getElementById("meat-suggest");
      if (!data || !data.ok) return;
      pendingConfirm = data.needsConfirm ? data.match : "";
      note.hidden = !pendingConfirm;
      note.textContent = pendingConfirm ? "Did you mean " + pendingConfirm + "?" : "";
      document.getElementById("keep-meat").hidden = !pendingConfirm;
    }).catch(function () {});
  });

  document.getElementById("add-meat-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var input = document.getElementById("new-meat");
    var extra = { meat: input.value };
    if (pendingConfirm) extra.confirm = pendingConfirm;
    post("meats_add", extra).then(function (data) {
      if (data && data.needsConfirm) {
        pendingConfirm = data.match;
        var note = document.getElementById("meat-suggest");
        note.hidden = false;
        note.textContent = "Did you mean " + data.match + "? Tap Add again to use it.";
        return;
      }
      if (!data || !data.ok) return;
      pendingConfirm = "";
      input.value = "";
      document.getElementById("meat-suggest").hidden = true;
      document.getElementById("keep-meat").hidden = true;
      loadMeats();
    });
  });

  document.getElementById("keep-meat").addEventListener("click", function () {
    var input = document.getElementById("new-meat");
    post("meats_add", { meat: input.value, confirm: input.value }).then(function (data) {
      if (!data || !data.ok) return;
      pendingConfirm = "";
      input.value = "";
      document.getElementById("meat-suggest").hidden = true;
      document.getElementById("keep-meat").hidden = true;
      loadMeats();
    });
  });

  var outMessage = null;

  function announce(text, meat) {
    var slot = document.getElementById("meat-status");
    if (slot) slot.textContent = text;
    outMessage = meat ? { name: meat, text: text } : null;
  }

  function announceSaved(docUrl) {
    var slot = document.getElementById("meat-status");
    if (!slot) return;
    slot.textContent = "";
    var desk = window.matchMedia && window.matchMedia(PRINT_QUERY).matches;
    if (!desk) {
      slot.textContent = "Saved. Print the meat sheet from the office computer.";
      return;
    }
    slot.appendChild(document.createTextNode("Saved. "));
    var link = document.createElement("a");
    link.href = "/volunteer/meats/print";
    link.textContent = "Print meat sheet";
    slot.appendChild(link);
    if (docUrl) {
      slot.appendChild(document.createTextNode(" "));
      var copy = document.createElement("a");
      copy.href = docUrl;
      copy.textContent = "Saved copy";
      slot.appendChild(copy);
    }
    slot.appendChild(document.createTextNode("."));
  }

  document.getElementById("meats-done").addEventListener("click", function () {
    var button = document.getElementById("meats-done");
    var names = [];
    document.querySelectorAll("#today-list input:checked").forEach(function (input) { names.push(input.value); });
    button.disabled = true;
    post("meats_done", { meats: names.join("|") }).then(function (data) {
      button.disabled = false;
      if (data && data.ok) {
        announceSaved(data.docUrl || "");
        syncPrintOffice();
        loadMeats();
      }
    }).catch(function () { button.disabled = false; });
  });

  if (code()) {
    post("check").then(function (data) {
      if (data && data.ok) openDash();
      else clearCode();
    }).catch(function () {});
  }
})();
