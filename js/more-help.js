/* Builds the More help page from js/more-help-data.js. */
(function () {
  var data = window.MORE_HELP;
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

  data.intro.forEach(function (line) {
    addText(root, "p", "", line);
  });

  var jump = document.createElement("nav");
  jump.className = "help-jump";
  jump.setAttribute("aria-label", "Sections");
  var jumpList = document.createElement("ul");
  data.sections.forEach(function (section) {
    var item = document.createElement("li");
    var link = document.createElement("a");
    link.href = "#" + section.id;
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
  danger.appendChild(document.createTextNode("."));
  root.appendChild(danger);

  addText(root, "p", "help-checked", data.checked);

  var count = 0;
  data.sections.forEach(function (section) {
    var block = document.createElement("section");
    block.id = section.id;
    block.className = "help-section";
    addText(block, "h2", "", section.title);
    section.entries.forEach(function (entry) {
      count += 1;
      var card = document.createElement("article");
      card.className = "help-card";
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
})();
