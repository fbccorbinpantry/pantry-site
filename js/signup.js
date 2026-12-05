/* Sign-up form. SIGNUP_URL is the only place the form address lives.
   Option lists live in signup/index.html so a volunteer can edit them in one place. */

(function () {
  var SIGNUP_URL =
    "https://script.google.com/macros/s/AKfycbyXdVrgvfl1haU17w8I2jUh9Uw6aOzsRZAscHDC7a0oiChp2hvr7-SaiE5QuDtG2Ix1eg/exec";

  var STEP_TITLES = [
    "About you",
    "Where you live",
    "Your household",
    "Income and help",
    "Food needs",
    "More about you"
  ];

  var REQUIRED_MSG = {
    first_name: "Please enter your first name.",
    last_name: "Please enter your last name.",
    street: "Please enter your street address.",
    city: "Please enter your city.",
    state: "Please choose your state.",
    zip: "Please enter a 5-digit ZIP code.",
    household_size: "Please enter a whole number from 1 to 30."
  };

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
    notes: 500
  };

  var HINTS = {
    dob: "dob-hint",
    household_size: "household_size-hint",
    income_monthly: "income_monthly-hint"
  };

  var DOB_MSG = "Please enter a real date, like 01/31/1990. It cannot be in the future.";
  var MEMBER_KEYS = ["first", "last", "dob", "relationship", "gender"];
  var TOP_FIELDS = [
    "first_name", "middle_name", "last_name", "maiden_name", "nickname", "dob", "language", "phone",
    "street", "apt", "city", "state", "zip", "mailing_address",
    "household_size", "household_disability", "household_military",
    "income_monthly", "certify_read", "benefits", "other_concerns",
    "dietary", "cooks_holiday_meals",
    "gender", "ethnicity", "marital_status", "education", "employment", "housing_type", "notes"
  ];

  function isValidDob(value, now) {
    var match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(value || "").trim());
    if (!match) return false;
    var month = Number(match[1]);
    var day = Number(match[2]);
    var year = Number(match[3]);
    if (year < 1900) return false;
    var date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return false;
    var today = now instanceof Date ? now : new Date();
    var end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return date.getTime() <= end.getTime();
  }

  function cleanPhone(value) {
    var digits = String(value || "").replace(/\D/g, "");
    if (digits.length === 11 && digits.charAt(0) === "1") digits = digits.slice(1);
    return digits;
  }

  function phoneOk(value) {
    if (!String(value || "").trim()) return true;
    return cleanPhone(value).length === 10;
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
    cleanPhone: cleanPhone,
    phoneOk: phoneOk,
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

  function syncAllGroups() {
    var groups = ["benefits", "other_concerns", "dietary", "ethnicity"];
    for (var i = 0; i < groups.length; i++) syncGroup(groups[i]);
  }

  function renumberMembers() {
    var people = document.querySelectorAll("#member-list .member");
    for (var i = 0; i < people.length; i++) {
      var n = i + 1;
      var legend = people[i].querySelector("legend");
      if (legend) legend.textContent = "Person " + n;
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
      errors.push({ name: name, message: "Please use " + max + " characters or fewer." });
    }
  }

  function validateMembers(errors) {
    var people = document.querySelectorAll("#member-list .member");
    for (var i = 0; i < people.length; i++) {
      var n = i + 1;
      if (!memberFilled(n)) continue;
      if (!fieldValue("member" + n + "_first")) {
        errors.push({ name: "member" + n + "_first", message: "Please enter this person's first name." });
      }
      var dob = fieldValue("member" + n + "_dob");
      if (dob && !isValidDob(dob)) errors.push({ name: "member" + n + "_dob", message: DOB_MSG });
      ["first", "last"].forEach(function (key) {
        if (fieldValue("member" + n + "_" + key).length > 100) {
          errors.push({ name: "member" + n + "_" + key, message: "Please use 100 characters or fewer." });
        }
      });
    }
  }

  function validateNames(errors, names) {
    for (var i = 0; i < names.length; i++) {
      var name = names[i];
      if (REQUIRED_MSG[name] && !fieldValue(name)) {
        errors.push({ name: name, message: REQUIRED_MSG[name] });
        continue;
      }
      if (name === "zip" && !/^\d{5}(-\d{4})?$/.test(fieldValue(name))) {
        errors.push({ name: name, message: REQUIRED_MSG.zip });
      }
      if (name === "household_size") {
        var size = fieldValue(name);
        if (!/^(?:[1-9]|[12]\d|30)$/.test(size)) {
          errors.push({ name: name, message: REQUIRED_MSG.household_size });
        }
      }
      if (name === "dob") {
        var dob = fieldValue(name);
        if (dob && !isValidDob(dob)) errors.push({ name: name, message: DOB_MSG });
      }
      if (name === "phone" && !phoneOk(fieldValue(name))) {
        errors.push({ name: name, message: "Please enter a 10-digit phone number." });
      }
      if (name === "income_monthly" && !parseIncome(fieldValue(name)).ok) {
        errors.push({ name: name, message: "Please enter a number from 0 to 100000." });
      }
      if (!selectOk(name)) errors.push({ name: name, message: "Please check this answer." });
      pushLimit(errors, name);
    }
  }

  var STEP_FIELDS = [
    ["first_name", "middle_name", "last_name", "maiden_name", "nickname", "dob", "language", "phone"],
    ["street", "apt", "city", "state", "zip", "mailing_address"],
    ["household_size", "household_disability", "household_military"],
    ["income_monthly", "certify_read", "benefits", "other_concerns"],
    ["dietary", "cooks_holiday_meals"],
    ["gender", "ethnicity", "marital_status", "education", "employment", "housing_type", "notes"]
  ];

  function validateStep(step) {
    syncAllGroups();
    renumberMembers();
    var errors = [];
    validateNames(errors, STEP_FIELDS[step - 1]);
    if (step === 3) validateMembers(errors);
    return errors;
  }

  function validateAll() {
    syncAllGroups();
    renumberMembers();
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

  function showFieldErrors(errors) {
    for (var i = 0; i < errors.length; i++) {
      var item = errors[i];
      var el = form.elements[item.name];
      var error = document.getElementById(item.name + "-error");
      var described = item.name + "-error";
      if (HINTS[item.name]) described += " " + HINTS[item.name];
      else if (document.getElementById(item.name + "-hint")) described += " " + item.name + "-hint";
      if (error) {
        error.hidden = false;
        error.textContent = item.message;
      }
      if (!el) continue;
      if (isRadioList(el)) {
        var group = document.getElementById(item.name + "-group");
        if (group) {
          group.setAttribute("aria-invalid", "true");
          group.setAttribute("aria-describedby", item.name + "-error");
        }
        continue;
      }
      el.setAttribute("aria-invalid", "true");
      el.setAttribute("aria-describedby", described);
    }
    var summary = document.getElementById("step-summary");
    if (summary) summary.hidden = false;
  }

  function focusField(name) {
    var el = form.elements[name];
    if (!el) return;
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
    if (current === 5 && stepEmpty(5)) nextButton.textContent = "Skip this step";
    else nextButton.textContent = "Next";
  }

  function showStep(n, focusHeading) {
    current = n;
    var steps = form.querySelectorAll(".step");
    for (var i = 0; i < steps.length; i++) {
      steps[i].hidden = Number(steps[i].getAttribute("data-step")) !== n;
    }
    var title = "Step " + n + " of 6: " + STEP_TITLES[n - 1];
    var status = document.getElementById("step-status");
    var meter = document.getElementById("step-meter");
    var fill = document.getElementById("step-meter-fill");
    if (status) status.textContent = title;
    if (meter) {
      meter.setAttribute("aria-valuenow", String(n));
      meter.setAttribute("aria-valuetext", title);
    }
    if (fill) fill.style.width = (n / 6 * 100) + "%";
    if (backButton) backButton.hidden = n === 1;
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

  function showFailure() {
    var box = document.getElementById("form-alert");
    var data = window.PANTRY || {};
    box.hidden = false;
    box.textContent = "";
    addParagraph(
      box,
      "We could not save your sign-up. Please try again. If it still does not work, call us and we will help you."
    );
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
      title.textContent = "You are signed up";
      title.tabIndex = -1;
    }
    document.title = "You are signed up | First Baptist Food Pantry";

    var box = document.createElement("div");
    box.className = "confirmation";
    addParagraph(box, "Thank you. A volunteer will check your info with you at your next visit.");

    if (data.hours) {
      var hours = document.createElement("p");
      hours.className = "easy-read";
      var hoursLabel = document.createElement("strong");
      hoursLabel.textContent = "Hours: ";
      hours.appendChild(hoursLabel);
      hours.appendChild(document.createTextNode(data.hours));
      box.appendChild(hours);
    }

    if (data.locationName) {
      var where = document.createElement("p");
      where.className = "easy-read";
      var whereLabel = document.createElement("strong");
      whereLabel.textContent = "Where: ";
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
      maps.textContent = "Open this address in maps";
      address.appendChild(maps);
      box.appendChild(address);
    }

    if (data.phone) {
      var call = document.createElement("p");
      var phone = document.createElement("a");
      phone.className = "stack-link";
      phone.href = data.phoneHref || "#phone";
      phone.textContent = "Call " + data.phone;
      call.appendChild(phone);
      box.appendChild(call);
    }

    var back = document.createElement("p");
    var home = document.createElement("a");
    home.className = "stack-link";
    home.href = "/";
    home.textContent = "Back to home";
    back.appendChild(home);
    box.appendChild(back);

    panel.textContent = "";
    panel.appendChild(box);
    if (title) title.focus();
  }

  function buildPayload() {
    syncAllGroups();
    renumberMembers();
    var params = new URLSearchParams();
    params.append("form_version", "2");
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
    button.textContent = isSending ? "Sending…" : "Sign up";
  }

  function onGroupChange(event) {
    var box = event.target;
    if (!box || box.type !== "checkbox" || !box.getAttribute("data-group")) return;
    var group = box.getAttribute("data-group");
    var boxes = form.querySelectorAll('input[type="checkbox"][data-group="' + group + '"]');
    if (box.checked && box.value === "Prefer not to say") {
      for (var i = 0; i < boxes.length; i++) {
        if (boxes[i] !== box) boxes[i].checked = false;
      }
    } else if (box.checked) {
      for (var j = 0; j < boxes.length; j++) {
        if (boxes[j].value === "Prefer not to say") boxes[j].checked = false;
      }
    }
    syncGroup(group);
  }

  form.addEventListener("input", function (event) {
    var name = event.target && event.target.name;
    if (name) clearFieldError(name);
    updateSkip();
  });

  form.addEventListener("change", function (event) {
    onGroupChange(event);
    var name = event.target && event.target.name;
    if (name) clearFieldError(name);
    updateSkip();
  });

  if (nextButton) {
    nextButton.addEventListener("click", function () {
      var errors = validateStep(current);
      if (errors.length) {
        showErrors(errors);
        return;
      }
      clearAllErrors();
      if (current < 6) showStep(current + 1, true);
    });
  }

  if (backButton) {
    backButton.addEventListener("click", function () {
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
      clearAllErrors();
      showStep(current + 1, true);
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
          showErrors([{ name: data.field, message: "Please check this answer." }]);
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

  showStep(1, false);
})();
