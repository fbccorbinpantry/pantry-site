/* Sign-up form. SIGNUP_URL is the only place the form address lives. */
(function () {
  var SIGNUP_URL =
    "https://script.google.com/macros/s/AKfycbyXdVrgvfl1haU17w8I2jUh9Uw6aOzsRZAscHDC7a0oiChp2hvr7-SaiE5QuDtG2Ix1eg/exec";

  var form = document.getElementById("signup-form");
  if (!form) return;

  var button = document.getElementById("submit-button");
  var sending = false;

  function val(name) {
    var el = form.elements[name];
    if (!el) return "";
    return String(el.value || "").trim();
  }

  function isValidDob(value) {
    var match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
    if (!match) return false;
    var month = Number(match[1]);
    var day = Number(match[2]);
    var year = Number(match[3]);
    if (year < 1900 || year > 2100) return false;
    var date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  }

  function validate() {
    var errors = [];
    function required(name, message) {
      if (!val(name)) errors.push({ name: name, message: message });
    }

    required("first_name", "Please enter your first name.");
    required("last_name", "Please enter your last name.");

    var dob = val("dob");
    if (dob && !isValidDob(dob)) {
      errors.push({
        name: "dob",
        message: "Please enter the date like this: MM/DD/YYYY."
      });
    }

    required("street", "Please enter your street address.");
    required("city", "Please enter your city.");
    required("state", "Please enter your state.");

    if (!/^\d{5}$/.test(val("zip"))) {
      errors.push({ name: "zip", message: "Please enter a 5-digit ZIP code." });
    }

    return errors;
  }

  function clearFieldError(field) {
    if (!field || !field.name) return;
    field.removeAttribute("aria-invalid");
    var error = document.getElementById(field.name + "-error");
    if (error) {
      error.hidden = true;
      error.textContent = "";
    }
    if (field.name === "dob") field.setAttribute("aria-describedby", "dob-hint");
    else field.removeAttribute("aria-describedby");
  }

  function showFieldErrors(errors) {
    for (var i = 0; i < errors.length; i++) {
      var item = errors[i];
      var field = form.elements[item.name];
      var error = document.getElementById(item.name + "-error");
      if (!field || !error) continue;
      field.setAttribute("aria-invalid", "true");
      var describedby = item.name + "-error";
      if (item.name === "dob") describedby += " dob-hint";
      field.setAttribute("aria-describedby", describedby);
      error.hidden = false;
      error.textContent = item.message;
    }
  }

  function collect() {
    return {
      first_name: val("first_name"),
      last_name: val("last_name"),
      dob: val("dob"),
      language: val("language"),
      street: val("street"),
      apt: val("apt"),
      city: val("city"),
      state: val("state"),
      zip: val("zip"),
      website: val("website")
    };
  }

  function setSending(isSending) {
    if (!button) return;
    button.disabled = isSending;
    button.setAttribute("aria-busy", isSending ? "true" : "false");
    button.textContent = isSending ? "Sending…" : "Sign up";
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

  var fields = form.querySelectorAll("input, select");
  for (var i = 0; i < fields.length; i++) {
    fields[i].addEventListener("input", function (event) {
      clearFieldError(event.target);
    });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (sending) return;

    var errors = validate();
    fields = form.querySelectorAll("input, select");
    for (var n = 0; n < fields.length; n++) clearFieldError(fields[n]);

    if (errors.length) {
      showFieldErrors(errors);
      var first = form.elements[errors[0].name];
      if (first) first.focus();
      return;
    }

    sending = true;
    setSending(true);

    // No custom headers. A URLSearchParams body stays a simple POST.
    fetch(SIGNUP_URL, {
      method: "POST",
      body: new URLSearchParams(collect())
    })
      .then(function (response) {
        return response.json();
      })
      .then(function (data) {
        if (data && data.ok === true) {
          showSuccess();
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
})();
