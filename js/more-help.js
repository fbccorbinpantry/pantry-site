/* Builds the More help page. The sheet wins when it loads. The file is the backup. */
(function () {
  var currentView = null;

  function render(data) {
  var root = document.getElementById("more-help");
  if (!data || !root) return;

  function telHref(number) {
    var digits = String(number || "").replace(/\D/g, "");
    if (digits.length === 10) return "tel:+1" + digits;
    if (digits.length === 11 && digits.charAt(0) === "1") return "tel:+" + digits;
    return "tel:" + digits;
  }

  function smsHref(item) {
    var href = "sms:" + String(item.number || "").replace(/\D/g, "");
    if (item.body) href += "?body=" + encodeURIComponent(item.body);
    return href;
  }

  function addText(parent, tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    el.textContent = text;
    parent.appendChild(el);
    return el;
  }

  function addLink(parent, href, label, external) {
    var link = document.createElement("a");
    link.className = "stack-link";
    link.href = href;
    link.textContent = label;
    if (external) link.rel = "noopener";
    parent.appendChild(link);
    return link;
  }

  function phoneItem(value) {
    if (typeof value === "string") return { label: "Call " + value, number: value };
    var number = value.number;
    var label = value.label || number;
    if (label.indexOf(number) === -1) label = label + ": " + number;
    return { label: label, number: number };
  }

  root.textContent = "";

  data.intro.forEach(function (line) {
    addText(root, "p", "", line);
  });

  var picker = document.createElement("div");
  picker.className = "county-toggle";
  picker.setAttribute("role", "group");
  picker.setAttribute("aria-label", "County");
  var countyChoices = [
    { id: "all", label: "All" },
    { id: "whitley", label: "Whitley" },
    { id: "knox", label: "Knox" },
    { id: "laurel", label: "Laurel" }
  ];
  countyChoices.forEach(function (choice) {
    var button = document.createElement("button");
    button.type = "button";
    button.textContent = choice.label;
    button.setAttribute("data-county", choice.id);
    button.setAttribute("aria-pressed", "false");
    picker.appendChild(button);
  });
  root.appendChild(picker);

  var tally = document.createElement("p");
  tally.id = "county-count";
  tally.className = "county-count";
  tally.setAttribute("aria-live", "polite");
  root.appendChild(tally);

  var jump = document.createElement("nav");
  jump.className = "help-jump";
  jump.setAttribute("aria-label", "Sections");
  var jumpList = document.createElement("ul");
  data.sections.forEach(function (section) {
    var item = document.createElement("li");
    var link = document.createElement("a");
    link.href = "#" + section.id;
    link.setAttribute("data-section", section.id);
    link.textContent = section.title;
    item.appendChild(link);
    jumpList.appendChild(item);
  });
  jump.appendChild(jumpList);
  root.appendChild(jump);

  var start = document.createElement("section");
  start.className = "help-call";
  start.id = "call-211";
  addText(start, "h2", "", data.start.title);
  addText(start, "p", "", data.start.text);
  addLink(start, telHref(data.start.phone), "Call " + data.start.phone, false);
  addLink(start, smsHref({ number: data.start.textNumber }), data.start.textLabel, false);
  addLink(start, data.start.link, data.start.linkLabel, true);
  root.appendChild(start);

  var danger = document.createElement("p");
  danger.className = "help-danger";
  danger.appendChild(document.createTextNode("In danger right now? "));
  var call911 = document.createElement("a");
  call911.className = "stack-link";
  call911.href = "tel:911";
  call911.textContent = "Call 911";
  danger.appendChild(call911);
  root.appendChild(danger);

  addText(root, "p", "help-checked", data.checked);

  var count = 0;
  data.sections.forEach(function (section) {
    var block = document.createElement("section");
    block.id = section.id;
    block.className = "help-section";
    addText(block, "h2", "", section.title);
    var empty = document.createElement("p");
    empty.className = "section-empty";
    empty.hidden = true;
    block.appendChild(empty);
    section.entries.forEach(function (entry) {
      count += 1;
      var card = document.createElement("article");
      card.className = "help-card";
      card.setAttribute("data-counties", (entry.counties || ["all"]).join(" "));
      addText(card, "h3", "", entry.name);
      addText(card, "p", "", entry.text);
      (entry.lines || []).forEach(function (line) {
        addText(card, "p", "help-line", line);
      });
      (entry.links || []).forEach(function (item) {
        addLink(card, item.href, item.label, /^https?:/i.test(item.href));
      });
      (entry.phones || []).forEach(function (item) {
        var phone = phoneItem(item);
        addLink(card, telHref(phone.number), phone.label, false);
      });
      (entry.texts || []).forEach(function (item) {
        addLink(card, smsHref(item), item.label, false);
      });
      block.appendChild(card);
    });
    root.appendChild(block);
  });

  root.setAttribute("data-entry-count", String(count));

  var currentCounty = "all";

  function countyName(county) {
    if (county === "whitley" || county === "knox" || county === "laurel" || county === "all") return county;
    return "all";
  }

  function showCounty(county) {
    county = countyName(county);
    currentCounty = county;
    var buttons = picker.querySelectorAll("button");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute("aria-pressed", buttons[i].getAttribute("data-county") === county ? "true" : "false");
    }
    var visible = 0;
    var sections = root.querySelectorAll(".help-section");
    for (var s = 0; s < sections.length; s++) {
      var cards = sections[s].querySelectorAll(".help-card");
      var shown = 0;
      for (var c = 0; c < cards.length; c++) {
        var tags = (cards[c].getAttribute("data-counties") || "all").split(/\s+/);
        var show = county === "all" || tags.indexOf("all") !== -1 || tags.indexOf(county) !== -1;
        cards[c].hidden = !show;
        if (show) shown += 1;
      }
      visible += shown;
      var note = sections[s].querySelector(".section-empty");
      if (note) {
        note.hidden = shown !== 0;
        note.textContent = shown === 0 ? "Nothing listed for this county." : "";
      }
    }
    tally.textContent = visible === 1 ? "1 listing" : visible + " listings";
    try { localStorage.setItem("moreHelpCounty", county); } catch (error) { /* storage off */ }
    var topic = (location.hash || "").replace(/^#/, "");
    var next = location.pathname + "?county=" + county + (topic ? "#" + topic : "");
    var now = location.pathname + location.search + location.hash;
    if (now !== next) history.replaceState(null, "", next);
  }

  picker.addEventListener("click", function (event) {
    var button = event.target.closest ? event.target.closest("button") : null;
    if (!button) return;
    showCounty(button.getAttribute("data-county"));
  });

  jump.addEventListener("click", function (event) {
    var link = event.target.closest ? event.target.closest("a") : null;
    if (!link) return;
    var id = link.getAttribute("data-section");
    var target = id && document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    showCounty(currentCounty);
    target.scrollIntoView();
    history.pushState(null, "", location.pathname + "?county=" + currentCounty + "#" + id);
  });

  currentView = showCounty;

  var startCounty = "all";
  try {
    var asked = new URLSearchParams(window.location.search).get("county");
    var saved = localStorage.getItem("moreHelpCounty");
    if (asked === "whitley" || asked === "knox" || asked === "laurel" || asked === "all") startCounty = asked;
    else if (saved === "whitley" || saved === "knox" || saved === "laurel" || saved === "all") startCounty = saved;
  } catch (error) { /* keep All */ }
  showCounty(startCounty);
  }

  if (window._pantryHelpPop) window.removeEventListener("popstate", window._pantryHelpPop);
  window._pantryHelpPop = function () {
    if (currentView) currentView(new URLSearchParams(location.search).get("county") || "all");
  };
  window.addEventListener("popstate", window._pantryHelpPop);

  function usable(data) {
    if (!data || data.ok !== true || !Array.isArray(data.sections)) return null;
    var count = 0;
    data.sections.forEach(function (section) { count += (section.entries || []).length; });
    return count ? data.sections : null;
  }

  function loadRemote() {
    var direct = (typeof PANTRY_API === "string" ? PANTRY_API : "") + "?action=links_public";
    return fetch("/api/help-links").then(function (response) { return response.json(); }).then(function (data) {
      var sections = usable(data);
      if (!sections) throw new Error("bad");
      return sections;
    }).catch(function () {
      return fetch(direct).then(function (response) { return response.json(); }).then(function (data) {
        var sections = usable(data);
        if (!sections) throw new Error("bad");
        return sections;
      });
    }).catch(function () { return null; });
  }

  if (window.MORE_HELP) render(window.MORE_HELP);
  loadRemote().then(function (sections) {
    if (!sections || !window.MORE_HELP) return;
    var next = {
      intro: window.MORE_HELP.intro,
      start: window.MORE_HELP.start,
      danger: window.MORE_HELP.danger,
      checked: window.MORE_HELP.checked,
      sections: sections
    };
    render(next);
  });
})();
