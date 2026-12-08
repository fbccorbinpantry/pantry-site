/* Sign-up form. SIGNUP_URL is the only place the form address lives.
   Option lists live in signup/index.html so a volunteer can edit them in one place. */

(function () {
  var SIGNUP_URL =
    "https://script.google.com/macros/s/AKfycbyXdVrgvfl1haU17w8I2jUh9Uw6aOzsRZAscHDC7a0oiChp2hvr7-SaiE5QuDtG2Ix1eg/exec";
  var ADDRESS_CHECK_ENABLED = true;

  var currentLang = "en";

  function t() {
    return window.signupStrings ? window.signupStrings(currentLang) : { errors: {}, steps: [], confirm: {}, labels: {}, options: {}, addressCheck: {} };
  }

  function fillKeepingNote(el, text) {
    if (!el) return;
    var note = null;
    for (var i = 0; i < el.children.length; i++) {
      if (el.children[i].classList && el.children[i].classList.contains("note")) note = el.children[i];
    }
    if (el.firstChild && el.firstChild.nodeType === 3) {
      el.firstChild.textContent = text + (note ? " " : "");
      return;
    }
    el.insertBefore(document.createTextNode(text + (note ? " " : "")), el.firstChild);
  }

  function optionGroup(select, strings) {
    var key = select.getAttribute("data-key");
    if (key && strings.options[key]) return strings.options[key];
    var name = select.name || "";
    if (strings.options[name]) return strings.options[name];
    var match = /^member\d+_(.+)$/.exec(name);
    if (match && strings.options[match[1]]) return strings.options[match[1]];
    return null;
  }

  function applyCopy() {
    var strings = t();
    document.documentElement.lang = currentLang;
    if (form) form.lang = currentLang;
    var heading = document.getElementById("signup-heading");
    if (heading && document.getElementById("signup-form")) document.title = strings.docTitle;
    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute("data-i18n");
      if (strings[key]) nodes[i].textContent = strings[key];
    }
    var statement = document.getElementById("income-statement");
    if (statement) statement.textContent = strings.statement;
    var dobHint = document.getElementById("dob-hint");
    if (dobHint) dobHint.textContent = strings.dobHint;
    var sizeHint = document.getElementById("household_size-hint");
    if (sizeHint) sizeHint.textContent = strings.sizeHint;
    var incomeHint = document.getElementById("income_monthly-hint");
    if (incomeHint) incomeHint.textContent = strings.incomeHint;
    var memberHints = document.querySelectorAll("[data-hint='dob']");
    for (var h = 0; h < memberHints.length; h++) memberHints[h].textContent = strings.dobHint;
    var notes = document.querySelectorAll("[data-note]");
    for (var n = 0; n < notes.length; n++) {
      notes[n].textContent = notes[n].getAttribute("data-note") === "required" ? strings.required : strings.optional;
    }
    var ids = Object.keys(strings.labels);
    for (var a = 0; a < ids.length; a++) {
      var labels = document.querySelectorAll('label[for="' + ids[a] + '"], label[data-for="' + ids[a] + '"]');
      for (var b = 0; b < labels.length; b++) fillKeepingNote(labels[b], strings.labels[ids[a]]);
    }
    ["household_disability", "benefits", "other_concerns", "dietary", "cooks_holiday_meals", "ethnicity", "phone_type", "snap"].forEach(function (id) {
      var group = document.getElementById(id + "-group");
      if (group && strings.labels[id]) fillKeepingNote(group.querySelector("legend"), strings.labels[id]);
    });
    var stepHeads = document.querySelectorAll(".step-heading");
    for (var s = 0; s < stepHeads.length; s++) stepHeads[s].textContent = strings.steps[s];
    var selects = document.querySelectorAll("#signup-form select, #member-template select");
    for (var c = 0; c < selects.length; c++) {
      var group = optionGroup(selects[c], strings);
      var options = selects[c].options;
      for (var o = 0; o < options.length; o++) {
        if (!options[o].value) options[o].textContent = strings.selectPlaceholder;
        else if (group && group[options[o].value]) options[o].textContent = group[options[o].value];
      }
    }
    var choices = document.querySelectorAll("#signup-form input[type='checkbox'][data-group], #signup-form input[type='radio']");
    for (var r = 0; r < choices.length; r++) {
      var choiceName = choices[r].getAttribute("data-group") || choices[r].name;
      var memberChoice = /^member\d+_(.+)$/.exec(choiceName || "");
      if (memberChoice) choiceName = memberChoice[1];
      var choiceDict = strings.options[choiceName];
      var choiceLabel = choices[r].nextElementSibling;
      if (choiceDict && choiceLabel && choiceDict[choices[r].value]) choiceLabel.textContent = choiceDict[choices[r].value];
    }
    var removes = document.querySelectorAll(".member-remove");
    for (var m = 0; m < removes.length; m++) removes[m].textContent = strings.remove;
    var add = document.getElementById("add-member");
    if (add) add.textContent = strings.addPerson;
    var langLabel = document.getElementById("lang-label");
    if (langLabel) langLabel.textContent = strings.langLabel;
    var summary = document.getElementById("step-summary");
    if (summary) summary.textContent = strings.summary;
  }

  var LIMITS = {
    first_name: 100,
    middle_name: 100,
    last_name: 100,
    maiden_name: 100,
    nickname: 60,
    street: 120,
    apt: 40,
    city: 80,
    mailing_address: 200,
    notes: 500,
    email: 120
  };

  var HINTS = {
    dob: "dob-hint",
    household_size: "household_size-hint",
    income_monthly: "income_monthly-hint"
  };

  var MEMBER_KEYS = ["first", "last", "dob", "relationship", "gender", "ethnicity"];
  var TOP_FIELDS = [
    "first_name", "middle_name", "last_name", "maiden_name", "nickname", "dob", "language", "phone", "phone_type", "email",
    "street", "apt", "city", "state", "county", "zip", "mailing_address", "address_verified", "zip4",
    "household_size", "household_disability", "household_military",
    "income_monthly", "certify_read", "snap", "benefits", "other_concerns",
    "dietary", "cooks_holiday_meals",
    "gender", "ethnicity", "marital_status", "education", "employment", "housing_type", "notes"
  ];

  function pad2(part) {
    var digits = String(part || "").replace(/\D/g, "");
    if (!digits) return "";
    if (digits.length === 1) return "0" + digits;
    return digits.slice(0, 2);
  }

  function formatDobDigits(digits) {
    if (!digits) return "";
    if (digits.length === 1 && digits.charAt(0) > "1") return "0" + digits.charAt(0) + "/";
    var month = digits.slice(0, Math.min(2, digits.length));
    if (digits.length < 2) return month;
    var rest = digits.slice(2);
    if (!rest) return month + "/";
    if (rest.length === 1 && rest.charAt(0) > "3") return month + "/0" + rest.charAt(0) + "/";
    var day = rest.slice(0, Math.min(2, rest.length));
    if (rest.length < 2) return month + "/" + day;
    var year = rest.slice(2, 6);
    return month + "/" + day + "/" + year;
  }

  function formatDob(value, previous) {
    var raw = String(value || "");
    var prev = String(previous || "");
    if (prev && raw === prev.slice(0, -1) && prev.charAt(prev.length - 1) === "/") {
      raw = raw.slice(0, -1);
    }
    var trimmed = raw.trim();
    var iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
    if (iso) return pad2(iso[2]) + "/" + pad2(iso[3]) + "/" + iso[1];
    if (/[/\-.]/.test(trimmed)) {
      var parts = trimmed.split(/[/\-.]/);
      var chunks = [];
      for (var p = 0; p < parts.length; p++) {
        var bit = parts[p].replace(/\D/g, "");
        if (bit) chunks.push(bit);
      }
      if (chunks.length === 3) {
        if (chunks[0].length === 4) return pad2(chunks[1]) + "/" + pad2(chunks[2]) + "/" + chunks[0].slice(0, 4);
        return pad2(chunks[0]) + "/" + pad2(chunks[1]) + "/" + chunks[2].slice(0, 4);
      }
    }
    return formatDobDigits(trimmed.replace(/\D/g, "").slice(0, 8));
  }

  function calendarDate(year, month, day) {
    var date = new Date(0);
    date.setHours(0, 0, 0, 0);
    date.setFullYear(year, month - 1, day);
    return date;
  }

  function dayFitsMonth(month, day, year) {
    if (month < 1 || month > 12 || day < 1 || day > 31) return false;
    var probe = year === undefined ? (month === 2 ? 2024 : 2001) : year;
    var date = calendarDate(probe, month, day);
    return date.getFullYear() === probe && date.getMonth() === month - 1 && date.getDate() === day;
  }

  function dobIssue(value, now) {
    var text = String(value || "").trim();
    if (!text) return "";
    var iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (iso) text = iso[2] + "/" + iso[3] + "/" + iso[1];
    var parts = /^(\d{1,2})(?:\/(\d{0,2})(?:\/(\d{0,4}))?)?$/.exec(text);
    if (!parts) return "incomplete";
    var monthText = parts[1];
    var dayText = parts[2];
    var yearText = parts[3];
    if (monthText.length < 2) return "incomplete";
    var month = Number(monthText);
    if (month < 1 || month > 12) return "month";
    if (dayText === undefined || dayText.length < 2) return "incomplete";
    var day = Number(dayText);
    if (yearText === undefined || yearText.length < 4) {
      return dayFitsMonth(month, day) ? "incomplete" : "day";
    }
    var year = Number(yearText);
    if (!dayFitsMonth(month, day, year)) return "day";
    var today = now instanceof Date ? now : new Date();
    var currentYear = today.getFullYear();
    if (year < 1900 || year > currentYear) return "year";
    var date = calendarDate(year, month, day);
    var end = calendarDate(today.getFullYear(), today.getMonth() + 1, today.getDate());
    if (date.getTime() > end.getTime()) return "future";
    return "";
  }

  function isValidDob(value, now) {
    var text = String(value || "").trim();
    if (!text) return false;
    return dobIssue(text, now) === "";
  }

  function dobMessage(value, now) {
    var issue = dobIssue(value, now);
    if (!issue) return "";
    var errors = t().errors;
    if (issue === "month") return errors.dobMonth;
    if (issue === "day") return errors.dobDay;
    if (issue === "year") return errors.dobYear;
    if (issue === "future") return errors.dobFuture;
    return errors.dobIncomplete;
  }

  function cleanPhone(value) {
    var digits = String(value || "").replace(/\D/g, "");
    if (digits.length === 11 && digits.charAt(0) === "1") digits = digits.slice(1);
    return digits;
  }

  function paintPhone(digits) {
    if (!digits) return "";
    if (digits.length < 3) return "(" + digits;
    var out = "(" + digits.slice(0, 3) + ")";
    if (digits.length === 3) return out;
    out += " " + digits.slice(3, Math.min(6, digits.length));
    if (digits.length > 6) out += "-" + digits.slice(6, 10);
    return out;
  }

  function formatPhone(value, previous) {
    var raw = String(value || "");
    var prev = String(previous || "");
    if (prev && raw === prev.slice(0, -1) && /[\s()\-]/.test(prev.charAt(prev.length - 1))) {
      raw = raw.slice(0, -1);
    }
    var digits = raw.replace(/\D/g, "");
    if (digits.length > 1 && digits.charAt(0) === "1") digits = digits.slice(1);
    digits = digits.slice(0, 10);
    if (digits === "1") return "1";
    return paintPhone(digits);
  }

  function phoneOk(value) {
    if (!String(value || "").trim()) return true;
    var digits = cleanPhone(value);
    if (!digits) return true;
    return digits.length === 10;
  }

  function looseAddress(value) {
    return String(value || "").toLowerCase().replace(/\s+/g, " ").trim();
  }

  function suggestionDiffers(typed, suggestion) {
    var offer = suggestion || {};
    var typedZip = String(typed.zip || "").replace(/\D/g, "").slice(0, 5);
    return looseAddress(typed.street) !== looseAddress(offer.street)
      || looseAddress(typed.apt) !== looseAddress(offer.apt)
      || looseAddress(typed.city) !== looseAddress(offer.city)
      || looseAddress(typed.state) !== looseAddress(offer.state)
      || typedZip !== String(offer.zip5 || "");
  }

  function titleWord(word) {
    var lower = String(word || "").toLowerCase();
    if (!lower) return "";
    if ({ n: 1, s: 1, e: 1, w: 1, ne: 1, nw: 1, se: 1, sw: 1 }[lower]) return lower.toUpperCase();
    return lower.split("-").map(function (part) {
      if (!part) return part;
      return part.charAt(0).toUpperCase() + part.slice(1);
    }).join("-");
  }

  function titleAddress(value) {
    return String(value || "").trim().replace(/\s+/g, " ").split(" ").map(titleWord).filter(Boolean).join(" ");
  }

  function parseIncome(value) {
    var text = String(value || "").trim();
    if (!text) return { ok: true, empty: true, value: "" };
    var cleaned = text.replace(/[$,\s]/g, "");
    if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return { ok: false, empty: false, value: "" };
    var num = Number(cleaned);
    if (num < 0 || num > 100000) return { ok: false, empty: false, value: "" };
    return { ok: true, empty: false, value: num };
  }

  function joinChecks(values) {
    var out = [];
    for (var i = 0; i < values.length; i++) {
      var text = String(values[i] || "").trim();
      if (text) out.push(text);
    }
    return out.join("|");
  }

  window.PantrySignup = {
    isValidDob: isValidDob,
    dobIssue: dobIssue,
    formatDob: formatDob,
    cleanPhone: cleanPhone,
    formatPhone: formatPhone,
    phoneOk: phoneOk,
    suggestionDiffers: suggestionDiffers,
    titleAddress: titleAddress,
    setAddressCheck: function (on) {
      ADDRESS_CHECK_ENABLED = !!on;
      return ADDRESS_CHECK_ENABLED;
    },
    parseIncome: parseIncome,
    joinChecks: joinChecks
  };

  var form = document.getElementById("signup-form");
  if (!form) return;

  var button = document.getElementById("submit-button");
  var nextButton = document.getElementById("step-next");
  var backButton = document.getElementById("step-back");
  var sending = false;
  var current = 1;

  function isRadioList(el) {
    return !!(el && typeof el.length === "number" && el[0] && el[0].type === "radio");
  }

  function fieldValue(name) {
    var el = form.elements[name];
    if (!el) return "";
    if (isRadioList(el)) return String(el.value || "").trim();
    if (el.type === "checkbox") return el.checked ? String(el.value || "") : "";
    return String(el.value || "").trim();
  }

  function syncGroup(group) {
    var boxes = form.querySelectorAll('input[type="checkbox"][data-group="' + group + '"]');
    var picked = [];
    for (var i = 0; i < boxes.length; i++) {
      if (boxes[i].checked) picked.push(boxes[i].value);
    }
    var hidden = document.getElementById(group);
    if (hidden) hidden.value = joinChecks(picked);
  }

  function syncMemberEthnicity() {
    var people = document.querySelectorAll("#member-list .member");
    for (var i = 0; i < people.length; i++) {
      var hidden = people[i].querySelector("input[type='hidden'][data-key='ethnicity']");
      if (!hidden || !hidden.name) continue;
      var boxes = people[i].querySelectorAll("input[type='checkbox'][data-group='" + hidden.name + "']");
      var picked = [];
      for (var b = 0; b < boxes.length; b++) {
        if (boxes[b].checked) picked.push(boxes[b].value);
      }
      hidden.value = joinChecks(picked);
    }
  }

  function syncAllGroups() {
    var groups = ["benefits", "other_concerns", "dietary", "ethnicity"];
    for (var i = 0; i < groups.length; i++) syncGroup(groups[i]);
    syncMemberEthnicity();
  }

  function renumberMembers() {
    var people = document.querySelectorAll("#member-list .member");
    for (var i = 0; i < people.length; i++) {
      var n = i + 1;
      var legend = people[i].querySelector("legend");
      if (legend) legend.textContent = t().person.replace("{n}", n);
      var inputs = people[i].querySelectorAll("[data-key]");
      for (var j = 0; j < inputs.length; j++) {
        var key = inputs[j].getAttribute("data-key");
        var name = "member" + n + "_" + key;
        inputs[j].name = name;
        inputs[j].id = name;
        var label = people[i].querySelector('label[data-for="' + key + '"]');
        if (label) label.htmlFor = name;
        var err = people[i].querySelector('[data-error="' + key + '"]');
        if (err) err.id = name + "-error";
        if (key === "ethnicity") {
          var ethnic = people[i].querySelector("[data-ethnicity]");
          if (ethnic) ethnic.id = name + "-group";
          var boxes = people[i].querySelectorAll("[data-ethnic-box]");
          for (var box = 0; box < boxes.length; box++) boxes[box].setAttribute("data-group", name);
        }
        var hint = people[i].querySelector('[data-hint="' + key + '"]');
        if (hint) {
          hint.id = name + "-hint";
          inputs[j].setAttribute("aria-describedby", hint.id);
        }
      }
    }
    var add = document.getElementById("add-member");
    if (add) add.disabled = people.length >= 10;
  }

  function memberFilled(n) {
    for (var i = 0; i < MEMBER_KEYS.length; i++) {
      if (fieldValue("member" + n + "_" + MEMBER_KEYS[i])) return true;
    }
    return false;
  }

  function selectOk(name) {
    var el = form.elements[name];
    if (!el || el.tagName !== "SELECT") return true;
    var value = fieldValue(name);
    if (!value) return true;
    for (var i = 0; i < el.options.length; i++) {
      if (el.options[i].value === value) return true;
    }
    return false;
  }

  function pushLimit(errors, name) {
    var max = LIMITS[name];
    if (!max) return;
    if (fieldValue(name).length > max) {
      errors.push({ name: name, message: t().errors.limit.replace("{n}", max) });
    }
  }

  function validateMembers(errors) {
    var people = document.querySelectorAll("#member-list .member");
    for (var i = 0; i < people.length; i++) {
      var n = i + 1;
      if (!memberFilled(n)) continue;
      if (!fieldValue("member" + n + "_first")) {
        errors.push({ name: "member" + n + "_first", message: t().errors.memberFirst });
      }
      var dob = fieldValue("member" + n + "_dob");
      var dobText = dobMessage(dob);
      if (dob && dobText) errors.push({ name: "member" + n + "_dob", message: dobText });
      if (!fieldValue("member" + n + "_ethnicity")) {
        errors.push({ name: "member" + n + "_ethnicity", message: t().errors.memberEthnicity });
      }
      ["first", "last"].forEach(function (key) {
        if (fieldValue("member" + n + "_" + key).length > 100) {
          errors.push({ name: "member" + n + "_" + key, message: t().errors.limit.replace("{n}", 100) });
        }
      });
    }
  }

  function validateNames(errors, names) {
    for (var i = 0; i < names.length; i++) {
      var name = names[i];
      if (t().errors[name] && name !== "dob" && name !== "phone" && name !== "email" && !fieldValue(name)) {
        errors.push({ name: name, message: t().errors[name] });
        continue;
      }
      if (name === "zip" && !/^\d{5}(-\d{4})?$/.test(fieldValue(name))) {
        errors.push({ name: name, message: t().errors.zip });
      }
      if (name === "household_size") {
        var size = fieldValue(name);
        if (!/^(?:[1-9]|[12]\d|30)$/.test(size)) {
          errors.push({ name: name, message: t().errors.household_size });
        }
      }
      if (name === "dob") {
        var dob = fieldValue(name);
        var dobText = dobMessage(dob);
        if (dob && dobText) errors.push({ name: name, message: dobText });
      }
      if (name === "phone" && !phoneOk(fieldValue(name))) {
        errors.push({ name: name, message: t().errors.phone });
      }
      if (name === "email" && fieldValue(name) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fieldValue(name))) {
        errors.push({ name: name, message: t().errors.email });
      }
      if (name === "income_monthly" && !parseIncome(fieldValue(name)).ok) {
        errors.push({ name: name, message: t().errors.income });
      }
      if (!selectOk(name)) errors.push({ name: name, message: t().errors.check });
      pushLimit(errors, name);
    }
  }

  var STEP_FIELDS = [
    ["first_name", "middle_name", "last_name", "maiden_name", "nickname", "dob", "language", "phone", "phone_type", "email", "ethnicity"],
    ["street", "apt", "city", "state", "county", "zip", "mailing_address"],
    ["household_size", "household_disability", "household_military"],
    ["income_monthly", "certify_read", "snap", "benefits", "other_concerns"],
    ["dietary", "cooks_holiday_meals"],
    ["gender", "marital_status", "education", "employment", "housing_type", "notes"]
  ];

  function validateStep(step) {
    renumberMembers();
    syncAllGroups();
    var errors = [];
    validateNames(errors, STEP_FIELDS[step - 1]);
    if (step === 3) validateMembers(errors);
    return errors;
  }

  function validateAll() {
    renumberMembers();
    syncAllGroups();
    var errors = [];
    for (var i = 0; i < STEP_FIELDS.length; i++) validateNames(errors, STEP_FIELDS[i]);
    validateMembers(errors);
    return errors;
  }

  function clearFieldError(name) {
    var el = form.elements[name];
    var error = document.getElementById(name + "-error");
    if (error) {
      error.hidden = true;
      error.textContent = "";
    }
    var group = document.getElementById(name + "-group");
    if (group) group.removeAttribute("aria-invalid");
    if (!el) return;
    if (isRadioList(el)) {
      for (var i = 0; i < el.length; i++) el[i].removeAttribute("aria-invalid");
      return;
    }
    el.removeAttribute("aria-invalid");
    if (HINTS[name]) el.setAttribute("aria-describedby", HINTS[name]);
    else if (el.id && document.getElementById(el.id + "-hint")) el.setAttribute("aria-describedby", el.id + "-hint");
    else el.removeAttribute("aria-describedby");
  }

  function clearAllErrors() {
    var named = form.querySelectorAll("input[name], select[name], textarea[name]");
    var seen = {};
    for (var i = 0; i < named.length; i++) {
      if (!named[i].name || seen[named[i].name]) continue;
      seen[named[i].name] = true;
      clearFieldError(named[i].name);
    }
    var summary = document.getElementById("step-summary");
    if (summary) summary.hidden = true;
  }

  function markFieldError(item) {
    var el = form.elements[item.name];
    var error = document.getElementById(item.name + "-error");
    var described = item.name + "-error";
    if (HINTS[item.name]) described += " " + HINTS[item.name];
    else if (document.getElementById(item.name + "-hint")) described += " " + item.name + "-hint";
    if (error) {
      error.hidden = false;
      error.textContent = item.message;
    }
    if (!el) return;
    if (el.type === "hidden") {
      var hiddenGroup = document.getElementById(item.name + "-group");
      if (hiddenGroup) {
        hiddenGroup.setAttribute("aria-invalid", "true");
        hiddenGroup.setAttribute("aria-describedby", item.name + "-error");
      }
      return;
    }
    if (isRadioList(el)) {
      var group = document.getElementById(item.name + "-group");
      if (group) {
        group.setAttribute("aria-invalid", "true");
        group.setAttribute("aria-describedby", item.name + "-error");
      }
      return;
    }
    el.setAttribute("aria-invalid", "true");
    el.setAttribute("aria-describedby", described);
  }

  function showFieldErrors(errors) {
    for (var i = 0; i < errors.length; i++) markFieldError(errors[i]);
    var summary = document.getElementById("step-summary");
    if (summary) summary.hidden = false;
  }

  function focusField(name) {
    var el = form.elements[name];
    if (!el) return;
    if (el.type === "hidden") {
      var group = document.getElementById(name + "-group");
      var box = group ? group.querySelector("input[type='checkbox'], input[type='radio']") : null;
      if (box && box.focus) box.focus();
      return;
    }
    var node = isRadioList(el) ? el[0] : el;
    if (node && node.focus) node.focus();
  }

  function stepOf(name) {
    var el = form.elements[name];
    var node = isRadioList(el) ? el[0] : el;
    if (!node || !node.closest) return 1;
    var step = node.closest(".step");
    return step ? Number(step.getAttribute("data-step")) : 1;
  }

  function stepEmpty(step) {
    var names = STEP_FIELDS[step - 1];
    for (var i = 0; i < names.length; i++) {
      if (fieldValue(names[i])) return false;
    }
    return true;
  }

  function updateSkip() {
    if (!nextButton) return;
    if (current === 5 && stepEmpty(5)) nextButton.textContent = t().skip;
    else nextButton.textContent = t().next;
  }

  function showStep(n, focusHeading) {
    current = n;
    var steps = form.querySelectorAll(".step");
    for (var i = 0; i < steps.length; i++) {
      steps[i].hidden = Number(steps[i].getAttribute("data-step")) !== n;
    }
    var title = t().stepLine.replace("{n}", n).replace("{title}", t().steps[n - 1]);
    var status = document.getElementById("step-status");
    var meter = document.getElementById("step-meter");
    var fill = document.getElementById("step-meter-fill");
    if (status) status.textContent = title;
    if (meter) {
      meter.setAttribute("aria-valuenow", String(n));
      meter.setAttribute("aria-valuetext", title);
    }
    if (fill) fill.style.width = (n / 6 * 100) + "%";
    if (backButton) {
      backButton.hidden = n === 1;
      backButton.textContent = t().back;
    }
    if (nextButton) nextButton.hidden = n === 6;
    if (button) button.hidden = n !== 6;
    var note = document.getElementById("privacy-note");
    if (note) note.hidden = n !== 6;
    updateSkip();
    if (focusHeading) {
      var heading = form.querySelector('.step[data-step="' + n + '"] .step-heading');
      var step = form.querySelector('.step[data-step="' + n + '"]');
      if (step && step.scrollIntoView) step.scrollIntoView();
      if (heading && heading.focus) heading.focus();
    }
  }

  function showErrors(errors) {
    clearAllErrors();
    if (!errors.length) return;
    var step = stepOf(errors[0].name);
    showStep(step, false);
    showFieldErrors(errors);
    var stepEl = form.querySelector('.step[data-step="' + step + '"]');
    if (stepEl && stepEl.scrollIntoView) stepEl.scrollIntoView();
    focusField(errors[0].name);
  }

  function addParagraph(parent, text) {
    var p = document.createElement("p");
    p.textContent = text;
    parent.appendChild(p);
    return p;
  }

  function addLead(parent, lead, rest) {
    var p = document.createElement("p");
    var strong = document.createElement("strong");
    strong.textContent = lead;
    p.appendChild(strong);
    p.appendChild(document.createTextNode(" " + rest));
    parent.appendChild(p);
    return p;
  }

  function showFailure() {
    var box = document.getElementById("form-alert");
    var data = window.PANTRY || {};
    box.hidden = false;
    box.textContent = "";
    addParagraph(box, t().errors.save);
    var phoneLine = document.createElement("p");
    var link = document.createElement("a");
    link.className = "stack-link";
    link.href = data.phoneHref || "#phone";
    link.textContent = data.phone || "";
    phoneLine.appendChild(link);
    box.appendChild(phoneLine);
    box.focus();
  }

  function showSuccess() {
    var panel = document.getElementById("signup-panel");
    var data = window.PANTRY || {};
    var title = document.querySelector("main h1");
    if (title) {
      title.textContent = t().confirm.title;
      title.tabIndex = -1;
    }
    document.title = t().confirm.title + " | First Baptist Food Pantry";

    var box = document.createElement("div");
    box.className = "confirmation";
    var copy = t().confirm;
    addParagraph(box, copy.thanks);
    addLead(box, copy.hereLead, copy.hereBody);
    addLead(box, copy.homeLead, copy.homeBody);

    if (data.hours) {
      var hours = document.createElement("p");
      hours.className = "easy-read";
      var hoursLabel = document.createElement("strong");
      hoursLabel.textContent = t().confirm.hours;
      hours.appendChild(hoursLabel);
      hours.appendChild(document.createTextNode(data.hours));
      box.appendChild(hours);
    }

    if (data.locationName) {
      var where = document.createElement("p");
      where.className = "easy-read";
      var whereLabel = document.createElement("strong");
      whereLabel.textContent = t().confirm.where;
      where.appendChild(whereLabel);
      where.appendChild(document.createTextNode(data.locationName));
      box.appendChild(where);
    }

    if (data.address) {
      var address = document.createElement("p");
      address.className = "easy-read";
      address.appendChild(document.createTextNode(data.address));
      var maps = document.createElement("a");
      maps.className = "stack-link";
      maps.href = data.mapsUrl || "#map";
      maps.referrerPolicy = "no-referrer";
      maps.textContent = t().confirm.maps;
      address.appendChild(maps);
      box.appendChild(address);
    }

    if (data.phone) {
      var call = document.createElement("p");
      var phone = document.createElement("a");
      phone.className = "stack-link";
      phone.href = data.phoneHref || "#phone";
      phone.textContent = t().confirm.call + data.phone;
      call.appendChild(phone);
      box.appendChild(call);
    }

    var back = document.createElement("p");
    var home = document.createElement("a");
    home.className = "stack-link";
    home.href = "/";
    home.textContent = t().confirm.back;
    back.appendChild(home);
    box.appendChild(back);

    panel.textContent = "";
    panel.appendChild(box);
    if (title) title.focus();
  }

  function buildPayload() {
    renumberMembers();
    syncAllGroups();
    var params = new URLSearchParams();
    params.append("form_version", "2");
    params.append("form_lang", currentLang);
    params.append("website", fieldValue("website"));
    for (var i = 0; i < TOP_FIELDS.length; i++) {
      params.append(TOP_FIELDS[i], fieldValue(TOP_FIELDS[i]));
    }
    var people = document.querySelectorAll("#member-list .member");
    for (var n = 1; n <= people.length; n++) {
      if (!memberFilled(n)) continue;
      for (var k = 0; k < MEMBER_KEYS.length; k++) {
        params.append("member" + n + "_" + MEMBER_KEYS[k], fieldValue("member" + n + "_" + MEMBER_KEYS[k]));
      }
    }
    return params;
  }

  window.PantrySignup.buildPayload = buildPayload;
  window.PantrySignup.renumberMembers = renumberMembers;

  function setSending(isSending) {
    if (!button) return;
    button.disabled = isSending;
    button.setAttribute("aria-busy", isSending ? "true" : "false");
    button.textContent = isSending ? t().sending : t().submit;
  }

  function onGroupChange(event) {
    var box = event.target;
    if (!box || box.type !== "checkbox" || !box.getAttribute("data-group")) return;
    var group = box.getAttribute("data-group");
    var boxes = form.querySelectorAll('input[type="checkbox"][data-group="' + group + '"]');
    var optOut = box.value === "Prefer not to say" || box.value === "Prefer not to answer";
    if (box.checked && optOut) {
      for (var i = 0; i < boxes.length; i++) {
        if (boxes[i] !== box) boxes[i].checked = false;
      }
    } else if (box.checked) {
      for (var j = 0; j < boxes.length; j++) {
        if (boxes[j].value === "Prefer not to say" || boxes[j].value === "Prefer not to answer") boxes[j].checked = false;
      }
    }
    syncGroup(group);
  }

  function isDobField(el) {
    if (!el || el.tagName !== "INPUT") return false;
    return el.id === "dob" || el.getAttribute("data-key") === "dob" || /_dob$/.test(el.name || "");
  }

  function applyDobFormat(el) {
    var prev = el._dobPrev || "";
    var original = el.value;
    var start = typeof el.selectionStart === "number" ? el.selectionStart : original.length;
    var atEnd = start === original.length && el.selectionEnd === original.length;
    var digitsBefore = String(original).slice(0, start).replace(/\D/g, "").length;
    var next = formatDob(original, prev);
    el._dobPrev = next;
    if (el.value !== next) el.value = next;
    if (!el.setSelectionRange) return;
    if (atEnd) {
      el.setSelectionRange(next.length, next.length);
      return;
    }
    var digitsBefore = String(el.value || "").slice(0, start).replace(/\D/g, "").length;
    var pos = 0;
    var seen = 0;
    while (pos < next.length && seen < digitsBefore) {
      if (/\d/.test(next.charAt(pos))) seen += 1;
      pos += 1;
    }
    if (next.charAt(pos) === "/") pos += 1;
    el.setSelectionRange(pos, pos);
  }

  function checkDobField(el) {
    if (!isDobField(el) || !el.name) return;
    var message = dobMessage(el.value);
    if (!message) {
      clearFieldError(el.name);
      return;
    }
    markFieldError({ name: el.name, message: message });
  }

  function applyPhoneFormat(el) {
    var prev = el._phonePrev || "";
    var original = el.value;
    var start = typeof el.selectionStart === "number" ? el.selectionStart : original.length;
    var atEnd = start === original.length && el.selectionEnd === original.length;
    var digitsBefore = String(original).slice(0, start).replace(/\D/g, "").length;
    var next = formatPhone(original, prev);
    el._phonePrev = next;
    if (el.value !== next) el.value = next;
    if (!el.setSelectionRange) return;
    if (atEnd) {
      el.setSelectionRange(next.length, next.length);
      return;
    }
    var pos = 0;
    var seen = 0;
    while (pos < next.length && seen < digitsBefore) {
      if (/\d/.test(next.charAt(pos))) seen += 1;
      pos += 1;
    }
    el.setSelectionRange(pos, pos);
  }

  function checkPhoneField(el) {
    if (!el || el.id !== "phone") return;
    var digits = cleanPhone(el.value);
    if (!String(el.value || "").trim() || !digits || digits.length === 10) {
      clearFieldError("phone");
      return;
    }
    markFieldError({ name: "phone", message: t().errors.phone });
  }

  form.addEventListener("input", function (event) {
    var target = event.target;
    if (isDobField(target)) applyDobFormat(target);
    if (target && target.id === "phone") applyPhoneFormat(target);
    var name = target && target.name;
    if (name) clearFieldError(name);
    updateSkip();
  });

  form.addEventListener("focusout", function (event) {
    checkDobField(event.target);
    checkPhoneField(event.target);
  });

  form.addEventListener("change", function (event) {
    onGroupChange(event);
    var name = event.target && event.target.name;
    if (name) clearFieldError(name);
    updateSkip();
  });

  var addressBusy = false;
  var addressCardMode = "";
  var addressSuggestion = null;
  var addressDpv = "";
  var settledKey = "";

  function addressKey() {
    return [fieldValue("street"), fieldValue("apt"), fieldValue("city"), fieldValue("state"), fieldValue("zip")].join("|");
  }

  function setAddressStatus(status, zip4) {
    var statusEl = document.getElementById("address_verified");
    var zip4El = document.getElementById("zip4");
    if (statusEl) statusEl.value = status;
    if (zip4El) zip4El.value = zip4 || "";
    settledKey = addressKey();
  }

  function hideAddressCard() {
    addressCardMode = "";
    addressSuggestion = null;
    addressDpv = "";
    var card = document.getElementById("address-check");
    if (card) card.hidden = true;
    if (nextButton && current !== 6) nextButton.hidden = false;
  }

  function showAddressCard(mode, suggestion, dpv) {
    addressCardMode = mode;
    addressSuggestion = suggestion || null;
    if (arguments.length > 2) addressDpv = dpv || "";
    var copy = t().addressCheck || {};
    var card = document.getElementById("address-check");
    var lead = document.getElementById("address-check-lead");
    var streetLine = document.getElementById("address-check-street");
    var placeLine = document.getElementById("address-check-place");
    var unitLine = document.getElementById("address-check-unit");
    var primary = document.getElementById("address-primary");
    var secondary = document.getElementById("address-secondary");
    if (!card || !lead || !primary) return;
    if (mode === "suggestion" && suggestion) {
      var zip = suggestion.zip5 || "";
      if (suggestion.zip4) zip = zip ? zip + "-" + suggestion.zip4 : suggestion.zip4;
      var city = titleAddress(suggestion.city || "");
      var state = String(suggestion.state || "").toUpperCase();
      var place = [city, state].filter(Boolean).join(", ");
      if (zip) place = place ? place + " " + zip : zip;
      lead.textContent = copy.found || "";
      if (streetLine) {
        var streetText = titleAddress(suggestion.street || "");
        var aptText = titleAddress(suggestion.apt || "");
        if (aptText) streetText = streetText ? streetText + ", " + aptText : aptText;
        streetLine.textContent = streetText;
        streetLine.hidden = !streetText;
      }
      if (placeLine) {
        placeLine.textContent = place;
        placeLine.hidden = !place;
      }
      if (unitLine) {
        unitLine.hidden = addressDpv !== "D";
        unitLine.textContent = addressDpv === "D" ? (copy.unit || "") : "";
      }
      primary.textContent = copy.use || "";
      if (secondary) {
        secondary.hidden = false;
        secondary.textContent = copy.keep || "";
      }
    } else {
      lead.textContent = copy.missing || "";
      if (streetLine) {
        streetLine.textContent = "";
        streetLine.hidden = true;
      }
      if (placeLine) {
        placeLine.textContent = "";
        placeLine.hidden = true;
      }
      if (unitLine) {
        unitLine.textContent = "";
        unitLine.hidden = true;
      }
      primary.textContent = copy.continue || "";
      if (secondary) secondary.hidden = true;
    }
    card.hidden = false;
    if (nextButton) nextButton.hidden = true;
    if (card.scrollIntoView) card.scrollIntoView();
    if (primary.focus) primary.focus();
  }

  function advance() {
    clearAllErrors();
    hideAddressCard();
    if (current < 6) showStep(current + 1, true);
  }

  function verifyAddress() {
    var params = new URLSearchParams();
    params.set("action", "verify_address");
    params.set("street", fieldValue("street"));
    params.set("apt", fieldValue("apt"));
    params.set("city", fieldValue("city"));
    params.set("state", fieldValue("state"));
    params.set("zip", fieldValue("zip"));
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = setTimeout(function () {
      if (controller) controller.abort();
    }, 5000);
    var options = controller ? { signal: controller.signal } : undefined;
    return fetch(SIGNUP_URL + "?" + params.toString(), options).then(function (response) {
      return response.json();
    }).then(function (data) {
      clearTimeout(timer);
      return data;
    }, function () {
      clearTimeout(timer);
      return null;
    });
  }

  function typedAddress() {
    return {
      street: fieldValue("street"),
      apt: fieldValue("apt"),
      city: fieldValue("city"),
      state: fieldValue("state"),
      zip: fieldValue("zip")
    };
  }

  function setNamed(name, value) {
    var el = form.elements[name];
    if (!el || isRadioList(el)) return;
    el.value = value == null ? "" : String(value);
  }

  function useSuggestion() {
    var suggestion = addressSuggestion || {};
    setNamed("street", titleAddress(suggestion.street || ""));
    if (suggestion.apt) setNamed("apt", titleAddress(suggestion.apt));
    setNamed("city", titleAddress(suggestion.city || ""));
    if (suggestion.state) setNamed("state", String(suggestion.state).toUpperCase());
    var zip = suggestion.zip5 || "";
    if (suggestion.zip4) zip = zip ? zip + "-" + suggestion.zip4 : suggestion.zip4;
    setNamed("zip", zip);
    setAddressStatus("usps", suggestion.zip4 || "");
    advance();
  }

  function releaseNext() {
    addressBusy = false;
    if (nextButton) {
      nextButton.disabled = false;
      nextButton.setAttribute("aria-busy", "false");
    }
  }

  function maybeVerifyAddress() {
    var street = fieldValue("street");
    var city = fieldValue("city");
    var state = fieldValue("state");
    var zip = fieldValue("zip");
    if (!ADDRESS_CHECK_ENABLED || !street || !city || !state || !zip) {
      setAddressStatus("unchecked", "");
      advance();
      return;
    }
    if (addressKey() === settledKey) {
      advance();
      return;
    }
    addressBusy = true;
    if (nextButton) {
      nextButton.disabled = true;
      nextButton.setAttribute("aria-busy", "true");
    }
    verifyAddress().then(function (data) {
      releaseNext();
      if (!data || data.ok !== true || data.usps === "error" || data.usps === "skipped") {
        setAddressStatus("unchecked", "");
        advance();
        return;
      }
      var suggestion = data.suggestion;
      if (data.match === true && suggestion) {
        var needsUnit = data.dpv === "D";
        if (suggestionDiffers(typedAddress(), suggestion) || needsUnit) {
          showAddressCard("suggestion", suggestion, data.dpv);
          return;
        }
        setAddressStatus("usps", suggestion.zip4 || "");
        advance();
        return;
      }
      showAddressCard("missing");
    });
  }

  if (nextButton) {
    nextButton.addEventListener("click", function () {
      if (addressBusy) return;
      var errors = validateStep(current);
      if (errors.length) {
        showErrors(errors);
        return;
      }
      if (current === 2) {
        maybeVerifyAddress();
        return;
      }
      advance();
    });
  }

  var addressPrimary = document.getElementById("address-primary");
  var addressSecondary = document.getElementById("address-secondary");
  if (addressPrimary) {
    addressPrimary.addEventListener("click", function () {
      if (addressCardMode === "suggestion") useSuggestion();
      else {
        setAddressStatus("not_found", "");
        advance();
      }
    });
  }
  if (addressSecondary) {
    addressSecondary.addEventListener("click", function () {
      setAddressStatus("kept", "");
      advance();
    });
  }

  if (backButton) {
    backButton.addEventListener("click", function () {
      if (addressCardMode) {
        hideAddressCard();
        return;
      }
      if (current > 1) showStep(current - 1, true);
    });
  }

  var addMember = document.getElementById("add-member");
  var memberList = document.getElementById("member-list");
  if (addMember && memberList) {
    addMember.addEventListener("click", function () {
      if (memberList.querySelectorAll(".member").length >= 10) return;
      var tmpl = document.getElementById("member-template");
      memberList.appendChild(tmpl.content.cloneNode(true));
      renumberMembers();
      applyCopy();
      var people = memberList.querySelectorAll(".member");
      var first = people[people.length - 1].querySelector("input");
      if (first) first.focus();
    });
    memberList.addEventListener("click", function (event) {
      var remove = event.target.closest ? event.target.closest(".member-remove") : null;
      if (!remove) return;
      var member = remove.closest(".member");
      if (member) member.remove();
      renumberMembers();
    });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (sending) return;
    if (current < 6) {
      var stepErrors = validateStep(current);
      if (stepErrors.length) {
        showErrors(stepErrors);
        return;
      }
      if (current === 2) {
        maybeVerifyAddress();
        return;
      }
      advance();
      return;
    }

    var errors = validateAll();
    if (errors.length) {
      showErrors(errors);
      return;
    }
    clearAllErrors();

    sending = true;
    setSending(true);
    var alertBox = document.getElementById("form-alert");
    if (alertBox) {
      alertBox.hidden = true;
      alertBox.textContent = "";
    }

    // No custom headers. A URLSearchParams body stays a simple POST.
    fetch(SIGNUP_URL, {
      method: "POST",
      body: buildPayload()
    })
      .then(function (response) {
        return response.json();
      })
      .then(function (data) {
        if (data && data.ok === true) {
          showSuccess();
          return;
        }
        if (data && data.field && form.elements[data.field]) {
          showErrors([{ name: data.field, message: t().errors.check }]);
          return;
        }
        showFailure();
      })
      .catch(function () {
        showFailure();
      })
      .then(function () {
        sending = false;
        if (document.getElementById("submit-button")) setSending(false);
      });
  });

  function setLang(lang) {
    currentLang = lang === "es" ? "es" : "en";
    var hidden = document.getElementById("form_lang");
    if (hidden) hidden.value = currentLang;
    var enBtn = document.getElementById("lang-en");
    var esBtn = document.getElementById("lang-es");
    if (enBtn) enBtn.setAttribute("aria-pressed", currentLang === "en" ? "true" : "false");
    if (esBtn) esBtn.setAttribute("aria-pressed", currentLang === "es" ? "true" : "false");
    applyCopy();
    renumberMembers();
    showStep(current, false);
    if (addressCardMode === "suggestion" && addressSuggestion) showAddressCard("suggestion", addressSuggestion);
    else if (addressCardMode === "missing") showAddressCard("missing");
    try { localStorage.setItem("signupLang", currentLang); } catch (error) { /* storage off */ }
  }

  var startLang = "en";
  try {
    var asked = new URLSearchParams(window.location.search).get("lang");
    var saved = localStorage.getItem("signupLang");
    if (asked === "es" || asked === "en") startLang = asked;
    else if (saved === "es" || saved === "en") startLang = saved;
  } catch (error) { /* keep English */ }
  setLang(startLang);
  var enButton = document.getElementById("lang-en");
  var esButton = document.getElementById("lang-es");
  if (enButton) enButton.addEventListener("click", function () { setLang("en"); });
  if (esButton) esButton.addEventListener("click", function () { setLang("es"); });
})();
