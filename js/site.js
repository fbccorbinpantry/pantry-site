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
    var hint = document.createElement("span");
    hint.className = "visually-hidden";
    hint.textContent = " (opens in a new tab)";
    link.appendChild(hint);
    slot.appendChild(note);
    slot.appendChild(link);
  }
})();
