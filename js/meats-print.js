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

  function paint(data) {
    document.getElementById("print-locked").hidden = true;
    sheet.hidden = false;
    document.getElementById("print-date").textContent = data.dateLabel || "";
    var season = data.season || "spring";
    var src = "/images/meats/" + season + ".png";
    document.getElementById("art-left").src = src;
    document.getElementById("art-right").src = src;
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
