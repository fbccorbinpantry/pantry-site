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
    if (!Object.prototype.hasOwnProperty.call(text, key)) continue;
    el.textContent = text[key];
    if (el.tagName === "A" && key === "phone") {
      el.setAttribute("href", data.phoneHref || "#phone");
    }
    if (el.tagName === "A" && key === "email") {
      el.setAttribute("href", data.emailHref || "#email");
    }
  }
})();
