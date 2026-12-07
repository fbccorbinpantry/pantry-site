/* Print today's meats from the dashboard. The code is checked on the server. */
(function () {
  var KEY = "pantryVolunteerCode";
  var sheet = document.getElementById("print-sheet");
  if (!sheet) return;

  function code() {
    try { return localStorage.getItem(KEY) || ""; } catch (err) { return ""; }
  }

  function post(action) {
    var body = new URLSearchParams();
    body.set("action", action);
    body.set("volunteer_code", code());
    body.set("device_id", window.pantryDeviceId ? pantryDeviceId() : "");
    body.set("website", "");
    return fetch(PANTRY_API, { method: "POST", body: body }).then(function (response) { return response.json(); });
  }

  var MOTIF = {
    winter: '<path d="M32 4v56M8 18l48 28M8 46L56 18"/><path d="M32 12l3 7M32 12l-3 7M32 52l3-7M32 52l-3-7M14 22l7 2M50 42l-7-2M14 42l7-2M50 22l-7 2"/>',
    spring: '<circle cx="32" cy="32" r="7"/><circle cx="32" cy="14" r="8"/><circle cx="49" cy="26" r="8"/><circle cx="42" cy="46" r="8"/><circle cx="22" cy="46" r="8"/><circle cx="15" cy="26" r="8"/>',
    summer: '<circle cx="32" cy="32" r="10"/><path d="M32 6v10M32 48v10M6 32h10M48 32h10M13 13l7 7M44 44l7 7M51 13l-7 7M20 44l-7 7"/>',
    easter: '<ellipse cx="32" cy="36" rx="16" ry="22"/><path d="M18 34h28M20 42h24"/><circle cx="32" cy="14" r="4"/>',
    halloween: '<path d="M32 16c8 0 10 6 8 8 10 2 16 12 14 22-2 12-12 16-22 16S10 58 8 46C6 36 12 26 22 24c-1-4 2-8 10-8z"/><path d="M32 16c2-8 8-10 12-8"/>',
    thanksgiving: '<path d="M32 58c0-16-16-20-20-34 10 2 14-8 20-16 6 8 10 18 20 16-4 14-20 18-20 34z"/><path d="M32 22v30M32 34l-8-6M32 40l8-6"/>'
  };

  function motif(season) {
    return MOTIF[season] || MOTIF.spring;
  }

  function mark(season, size, corner) {
    var attr = corner ? ' data-corner="' + corner + '" class="print-corner print-corner-' + corner + '"' : ' class="print-mark"';
    return '<svg' + attr + ' width="' + size + '" height="' + size + '" viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
      '<g fill="none" stroke="#3f3f46" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">' + motif(season) + '</g></svg>';
  }

  function edge(season, count) {
    var html = "";
    for (var i = 0; i < count; i++) html += mark(season, 26, "");
    return html;
  }

  function paintFrame(season) {
    var frame = document.getElementById("print-frame");
    if (!frame) return;
    sheet.setAttribute("data-season", season);
    frame.textContent = "";
    frame.insertAdjacentHTML("beforeend",
      '<div class="print-ring"></div><div class="print-ring-inner"></div>' +
      mark(season, 76, "tl") + mark(season, 76, "tr") + mark(season, 76, "bl") + mark(season, 76, "br") +
      '<div class="print-edge print-edge-top">' + edge(season, 5) + '</div>' +
      '<div class="print-edge print-edge-bottom">' + edge(season, 5) + '</div>' +
      '<div class="print-edge print-edge-left">' + edge(season, 4) + '</div>' +
      '<div class="print-edge print-edge-right">' + edge(season, 4) + '</div>'
    );
  }

  function paint(data) {
    document.getElementById("print-locked").hidden = true;
    sheet.hidden = false;
    document.getElementById("print-date").textContent = data.dateLabel || "";
    paintFrame(data.season || "spring");
    var list = document.getElementById("print-list");
    list.textContent = "";
    (data.items || []).forEach(function (item) {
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

  if (!code()) return;
  post("check").then(function (gate) {
    if (!gate || !gate.ok) return;
    return post("meats_print");
  }).then(function (data) {
    if (data && data.ok) paint(data);
  }).catch(function () {});
})();
