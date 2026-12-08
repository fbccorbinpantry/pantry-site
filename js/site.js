(function () {
  var data = window.PANTRY;
  if (!data) return;

  var text = {
    hours: data.hours || "",
    locationName: data.locationName || "",
    address: data.address || "",
    counties: data.countyList || "",
    phone: data.phone || "",
    email: data.email || ""
  };

  var nodes = document.querySelectorAll("[data-pantry]");
  for (var i = 0; i < nodes.length; i++) {
    var el = nodes[i];
    var key = el.getAttribute("data-pantry");
    if (key === "maps") {
      if (data.mapsUrl) el.setAttribute("href", data.mapsUrl);
      continue;
    }
    if (key === "church") {
      if (el.tagName === "A" && data.churchUrl) el.setAttribute("href", data.churchUrl);
      continue;
    }
    if (!Object.prototype.hasOwnProperty.call(text, key)) continue;
    el.textContent = text[key];
    if (el.tagName === "A" && key === "phone") {
      el.setAttribute("href", data.phoneHref || "#phone");
    }
    if (el.tagName === "A" && key === "email") {
      el.setAttribute("href", data.emailHref || "#email");
    }
  }

  var donateSlot = document.getElementById("donate-slot");
  if (donateSlot) renderDonate(donateSlot, data);
  var tefapChart = document.getElementById("tefap-chart");
  if (tefapChart) renderTefap(tefapChart, data);

  function money(amount) {
    var n = Number(amount);
    if (!isFinite(n)) return "";
    return "$" + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function renderTefap(slot, facts) {
    var amounts = Array.isArray(facts.tefapMonthly) ? facts.tefapMonthly : [];
    var year = facts.tefapYear || "";
    slot.textContent = "";
    var table = document.createElement("table");
    table.className = "income-chart";
    var caption = document.createElement("caption");
    caption.textContent = "Monthly income before taxes" + (year ? ", " + year : "");
    table.appendChild(caption);
    var head = document.createElement("thead");
    var headRow = document.createElement("tr");
    ["Household size", "Monthly income before taxes"].forEach(function (label) {
      var th = document.createElement("th");
      th.scope = "col";
      th.textContent = label;
      headRow.appendChild(th);
    });
    head.appendChild(headRow);
    table.appendChild(head);
    var body = document.createElement("tbody");
    for (var i = 0; i < amounts.length; i++) {
      var row = document.createElement("tr");
      var size = document.createElement("th");
      size.scope = "row";
      size.textContent = String(i + 1);
      var income = document.createElement("td");
      income.textContent = money(amounts[i]);
      row.appendChild(size);
      row.appendChild(income);
      body.appendChild(row);
    }
    if (facts.tefapExtra) {
      var extra = document.createElement("tr");
      var extraSize = document.createElement("th");
      extraSize.scope = "row";
      extraSize.textContent = "Each extra person";
      var extraIncome = document.createElement("td");
      extraIncome.textContent = "Add " + money(facts.tefapExtra);
      extra.appendChild(extraSize);
      extra.appendChild(extraIncome);
      body.appendChild(extra);
    }
    table.appendChild(body);
    slot.appendChild(table);
  }

  function renderDonate(slot, facts) {
    var raw = String(facts.donateUrl || "").trim();
    var safe = /^https?:\/\//i.test(raw) ? raw : "";
    slot.textContent = "";

    if (!safe) {
      var soon = document.createElement("button");
      soon.type = "button";
      soon.className = "button donate-soon";
      soon.disabled = true;
      soon.setAttribute("aria-disabled", "true");
      soon.textContent = "Donate: coming soon";
      slot.appendChild(soon);
      return;
    }

    var note = document.createElement("p");
    note.className = "donate-note";
    note.textContent = "Gifts go through First Baptist Church.";
    var link = document.createElement("a");
    link.className = "button";
    link.href = safe;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Donate";
    var hidden = document.createElement("span");
    hidden.className = "visually-hidden";
    hidden.textContent = " (opens in a new tab)";
    link.appendChild(hidden);
    slot.appendChild(note);
    slot.appendChild(link);
    var hintText = String(facts.donateHint || "").trim();
    if (hintText) {
      var hint = document.createElement("p");
      hint.className = "donate-hint";
      hint.textContent = hintText;
      slot.appendChild(hint);
    }
  }
})();
