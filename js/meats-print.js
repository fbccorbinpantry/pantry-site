/* Print today's meats from the dashboard. The code is checked on the server. */
(function () {
  var KEY = "pantryVolunteerCode";
  var sheet = document.getElementById("print-sheet");
  if (!sheet) return;

  function code() {
    try {
      var saved = localStorage.getItem(KEY);
      if (saved) return saved;
    } catch (err) { /* try this tab */ }
    try { return sessionStorage.getItem(KEY) || ""; } catch (err) { return ""; }
  }

  function easternParts() {
    var parts = {};
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      month: "numeric",
      day: "numeric",
      weekday: "short"
    }).formatToParts(new Date()).forEach(function (part) {
      if (part.type !== "literal") parts[part.type] = part.value;
    });
    return parts;
  }

  function easternLabel() {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric"
    }).format(new Date());
  }

  function easternSeason() {
    var parts = easternParts();
    var month = Number(parts.month);
    var day = Number(parts.day);
    if (month === 11 && day >= 20 && day <= 30) return "thanksgiving";
    if (month === 10) return "halloween";
    if (month === 12 || (month === 1 && day <= 6)) return "winter";
    if (month >= 6 && month <= 8) return "summer";
    return "spring";
  }

  function post(action) {
    var body = new URLSearchParams();
    body.set("action", action);
    body.set("volunteer_code", code());
    body.set("device_id", window.pantryDeviceId ? pantryDeviceId() : "");
    body.set("website", "");
    return fetch(PANTRY_API, { method: "POST", body: body }).then(function (response) { return response.json(); });
  }

  function snowflake(cx, cy, len) {
    var d = "";
    for (var i = 0; i < 6; i++) {
      var a = Math.PI / 3 * i - Math.PI / 2;
      var x = cx + Math.cos(a) * len;
      var y = cy + Math.sin(a) * len;
      d += "M" + cx + " " + cy + "L" + x.toFixed(1) + " " + y.toFixed(1);
      var branches = [0.45, 0.72];
      for (var b = 0; b < branches.length; b++) {
        var bx = cx + Math.cos(a) * len * branches[b];
        var by = cy + Math.sin(a) * len * branches[b];
        var bl = len * 0.28;
        d += "M" + bx.toFixed(1) + " " + by.toFixed(1) + "L" + (bx + Math.cos(a + 0.7) * bl).toFixed(1) + " " + (by + Math.sin(a + 0.7) * bl).toFixed(1);
        d += "M" + bx.toFixed(1) + " " + by.toFixed(1) + "L" + (bx + Math.cos(a - 0.7) * bl).toFixed(1) + " " + (by + Math.sin(a - 0.7) * bl).toFixed(1);
      }
    }
    return '<path d="' + d + '" fill="none" stroke="#999" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="5" fill="#ddd"/>';
  }

  function picture(season) {
    if (season === "spring") {
      return '<g fill="#ddd"><circle cx="100" cy="58" r="22"/><circle cx="138" cy="80" r="22"/><circle cx="138" cy="124" r="22"/><circle cx="100" cy="146" r="22"/><circle cx="62" cy="124" r="22"/><circle cx="62" cy="80" r="22"/></g><circle cx="100" cy="102" r="14" fill="#bbb"/>';
    }
    if (season === "summer") {
      return '<circle cx="100" cy="100" r="28" fill="#eee" stroke="#999" stroke-width="4"/>' + snowflake(100, 100, 78);
    }
    if (season === "easter") {
      return '<ellipse cx="100" cy="108" rx="46" ry="62" fill="#eee" stroke="#999" stroke-width="4"/><path d="M58 104h84M64 128h72" fill="none" stroke="#aaa" stroke-width="4" stroke-linecap="round"/>';
    }
    if (season === "halloween") {
      return '<ellipse cx="100" cy="112" rx="58" ry="48" fill="#ddd" stroke="#999" stroke-width="4"/><path d="M100 64v96M78 70v88M122 70v88" fill="none" stroke="#aaa" stroke-width="3"/><path d="M100 64c18-20 36-8 28-4" fill="none" stroke="#999" stroke-width="4" stroke-linecap="round"/>';
    }
    if (season === "thanksgiving") {
      return '<ellipse cx="100" cy="104" rx="34" ry="70" transform="rotate(28 100 104)" fill="#ddd"/><path d="M78 150L124 58" fill="none" stroke="#999" stroke-width="4" stroke-linecap="round"/>';
    }
    return snowflake(100, 78, 70) +
      '<g fill="#ddd"><ellipse cx="70" cy="150" rx="36" ry="14" transform="rotate(-40 70 150)"/><ellipse cx="130" cy="150" rx="36" ry="14" transform="rotate(40 130 150)"/><ellipse cx="100" cy="136" rx="32" ry="12"/></g>' +
      '<g fill="#bbb"><circle cx="100" cy="156" r="8"/><circle cx="84" cy="166" r="6"/><circle cx="116" cy="166" r="6"/></g>';
  }

  function mark(season, size, corner) {
    var attr = corner ? ' data-corner="' + corner + '" class="print-corner print-corner-' + corner + '"' : ' class="print-mark"';
    return '<svg' + attr + ' width="' + size + '" height="' + size + '" viewBox="0 0 200 200" aria-hidden="true" focusable="false">' + picture(season) + '</svg>';
  }

  function edge(season, count) {
    var html = "";
    for (var i = 0; i < count; i++) html += mark(season, 34, "");
    return html;
  }

  function frameHtml(season) {
    return '<div class="print-frame" aria-hidden="true">' +
      '<div class="print-ring"></div><div class="print-ring-inner"></div>' +
      mark(season, 134, "tl") + mark(season, 134, "tr") + mark(season, 134, "bl") + mark(season, 134, "br") +
      '<div class="print-edge print-edge-top">' + edge(season, 5) + '</div>' +
      '<div class="print-edge print-edge-bottom">' + edge(season, 5) + '</div>' +
      '<div class="print-edge print-edge-left">' + edge(season, 6) + '</div>' +
      '<div class="print-edge print-edge-right">' + edge(season, 6) + '</div>' +
      '</div>';
  }

  function copyHtml(season, index) {
    var dateId = index === 0 ? ' id="print-date"' : "";
    var ruleId = index === 0 ? ' id="print-rule"' : "";
    var listId = index === 0 ? ' id="print-list"' : "";
    return '<section class="print-copy" data-season="' + season + '">' + frameHtml(season) +
      '<div class="print-body"><h1>Today\'s Meats</h1><p class="print-date"' + dateId + '></p>' +
      '<p class="print-rule"' + ruleId + '></p>' +
      '<ul class="meats-list"' + listId + '></ul><p class="print-note">While supplies last.</p></div></section>';
  }

  function fillList(list, items) {
    list.textContent = "";
    (items || []).forEach(function (item) {
      var li = document.createElement("li");
      if (item.out) {
        var struck = document.createElement("s");
        struck.textContent = item.name;
        li.appendChild(struck);
        li.appendChild(document.createTextNode(" Out"));
      } else {
        li.textContent = item.name;
      }
      list.appendChild(li);
    });
  }

  var painted = false;

  function showLocked() {
    document.getElementById("print-locked").hidden = false;
    document.getElementById("print-status").hidden = true;
  }

  function showProblem() {
    document.getElementById("print-locked").hidden = true;
    document.getElementById("print-status").hidden = false;
  }

  function paint(data) {
    if (painted) return;
    painted = true;
    document.getElementById("print-locked").hidden = true;
    document.getElementById("print-status").hidden = true;
    sheet.hidden = false;
    var season = data.season || "spring";
    sheet.setAttribute("data-season", season);
    var copies = window.MEAT_SHEET_COPIES || 4;
    var host = document.getElementById("print-copies");
    var html = "";
    for (var n = 0; n < copies; n++) html += copyHtml(season, n);
    host.innerHTML = html;
    var dates = host.querySelectorAll(".print-date");
    var rule = window.MEAT_RULE_TEXT || "Pick 2 meats. Please choose 2 different ones.";
    for (var d = 0; d < dates.length; d++) dates[d].textContent = data.dateLabel || "";
    var rules = host.querySelectorAll(".print-rule");
    for (var r = 0; r < rules.length; r++) rules[r].textContent = rule;
    var lists = host.querySelectorAll(".meats-list");
    for (var i = 0; i < lists.length; i++) fillList(lists[i], data.items);
    var doc = document.getElementById("print-doc");
    if (data.docUrl) {
      doc.hidden = false;
      var link = document.createElement("a");
      link.href = data.docUrl;
      link.textContent = "Saved copy";
      doc.appendChild(link);
    }
    document.getElementById("print-now").addEventListener("click", function () { window.print(); });
    setTimeout(function () { window.print(); }, 400);
  }

  function paintFromState(state) {
    paint({
      season: easternSeason(),
      dateLabel: easternLabel(),
      items: state.today || [],
      docUrl: state.docUrl || ""
    });
  }

  function loadSheet() {
    if (!code()) {
      showLocked();
      return;
    }
    document.getElementById("print-locked").hidden = true;
    document.getElementById("print-status").hidden = true;
    post("check").then(function (gate) {
      if (!gate || !gate.ok) {
        showLocked();
        return null;
      }
      return post("meats_print");
    }).then(function (data) {
      if (!data) return;
      if (data.ok && data.dateLabel) {
        paint(data);
        return;
      }
      return post("meats_state").then(function (state) {
        if (state && state.ok) paintFromState(state);
        else showProblem();
      });
    }).catch(function () {
      if (!code()) {
        showLocked();
        return;
      }
      post("meats_state").then(function (state) {
        if (state && state.ok) paintFromState(state);
        else showProblem();
      }).catch(showProblem);
    });
  }

  loadSheet();
  window.addEventListener("pageshow", function (event) {
    if (!event.persisted || painted) return;
    loadSheet();
  });
})();
