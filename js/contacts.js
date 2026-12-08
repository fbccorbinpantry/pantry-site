/* Private pantry contacts. The code is checked on the server. */
(function () {
  var KEY = "pantryVolunteerCode";
  var app = document.getElementById("contacts-app");
  if (!app) return;
  var editing = "";

  function code() {
    try { return localStorage.getItem(KEY) || ""; } catch (err) { return ""; }
  }

  function post(action, extra) {
    var body = new URLSearchParams();
    body.set("action", action);
    body.set("volunteer_code", code());
    body.set("device_id", window.pantryDeviceId ? pantryDeviceId() : "");
    body.set("website", document.getElementById("website").value || "");
    Object.keys(extra || {}).forEach(function (key) { body.set(key, extra[key]); });
    return fetch(PANTRY_API, { method: "POST", body: body }).then(function (response) { return response.json(); });
  }

  function digits(value) {
    var phone = String(value || "").replace(/\D/g, "");
    if (phone.length === 11 && phone.charAt(0) === "1") phone = phone.slice(1);
    return phone;
  }

  function pretty(value) {
    var phone = digits(value);
    if (phone.length !== 10) return phone;
    return "(" + phone.slice(0, 3) + ") " + phone.slice(3, 6) + "-" + phone.slice(6);
  }

  function addText(parent, tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    el.textContent = text;
    parent.appendChild(el);
    return el;
  }

  function showLocation(group) {
    document.getElementById("contact-location-row").hidden = group !== "Store";
  }

  function card(contact, removed) {
    var box = document.createElement("article");
    box.className = "help-card";
    var store = contact.group !== "Volunteer";
    addText(box, "h3", "contact-name", store ? (contact.location || contact.name) : contact.name);
    if (store && contact.role) addText(box, "p", "", contact.role);
    if (store && contact.name) addText(box, "p", "", contact.name);
    if (!store && contact.role) addText(box, "p", "", contact.role);
    if (contact.pickup) addText(box, "p", "", contact.pickup);
    if (contact.notes) addText(box, "p", "", contact.notes);
    if (contact.phone) {
      var call = document.createElement("a");
      call.className = "button";
      call.href = "tel:+1" + digits(contact.phone);
      call.textContent = "Call " + pretty(contact.phone);
      box.appendChild(call);
    }
    if (!removed) {
      var edit = document.createElement("button");
      edit.type = "button";
      edit.className = "button";
      edit.textContent = "Edit";
      edit.addEventListener("click", function () { openForm(contact); });
      var del = document.createElement("button");
      del.type = "button";
      del.className = "button button-secondary";
      del.textContent = "Delete";
      del.addEventListener("click", function () {
        if (!window.confirm("Are you sure?")) return;
        post("contacts_remove", { id: contact.id }).then(load);
      });
      box.appendChild(edit);
      box.appendChild(del);
    } else {
      var undo = document.createElement("button");
      undo.type = "button";
      undo.className = "button";
      undo.textContent = "Undo";
      undo.addEventListener("click", function () {
        post("contacts_undo", { id: contact.id }).then(load);
      });
      box.appendChild(undo);
    }
    return box;
  }

  function paint(list, id) {
    var box = document.getElementById(id);
    box.textContent = "";
    list.forEach(function (contact) { box.appendChild(card(contact, id === "contact-removed")); });
  }

  function load() {
    return post("contacts_list").then(function (data) {
      if (!data || !data.ok) return;
      document.getElementById("contacts-locked").hidden = true;
      app.hidden = false;
      var stores = [];
      var people = [];
      (data.contacts || []).forEach(function (contact) {
        if (contact.group === "Volunteer") people.push(contact);
        else stores.push(contact);
      });
      stores.sort(function (a, b) { return String(a.location).toLowerCase() < String(b.location).toLowerCase() ? -1 : 1; });
      people.sort(function (a, b) { return String(a.name).toLowerCase() < String(b.name).toLowerCase() ? -1 : 1; });
      paint(stores, "contact-stores");
      paint(people, "contact-people");
      paint(data.removed || [], "contact-removed");
    });
  }

  function openForm(contact) {
    editing = contact && contact.id ? contact.id : "";
    var group = contact && contact.group === "Volunteer" ? "Volunteer" : "Store";
    document.getElementById("contact-group").value = group;
    showLocation(group);
    document.getElementById("contact-location").value = contact ? contact.location : "";
    document.getElementById("contact-name").value = contact ? contact.name : "";
    document.getElementById("contact-phone").value = contact ? pretty(contact.phone) : "";
    document.getElementById("contact-role").value = contact ? contact.role : "";
    document.getElementById("contact-pickup").value = contact ? contact.pickup : "";
    document.getElementById("contact-notes").value = contact ? contact.notes : "";
    document.getElementById("contact-save").textContent = editing ? "Save" : "Add a contact";
    document.getElementById("contact-cancel").hidden = !editing;
    document.getElementById("contact-name").focus();
  }

  document.getElementById("contact-cancel").addEventListener("click", function () {
    editing = "";
    document.getElementById("contact-form").reset();
    document.getElementById("contact-save").textContent = "Add a contact";
    document.getElementById("contact-cancel").hidden = true;
    document.getElementById("contact-warning").hidden = true;
  });

  document.getElementById("contact-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var warning = document.getElementById("contact-warning");
    warning.hidden = true;
    post("contacts_save", {
      id: editing,
      group: document.getElementById("contact-group").value,
      location: document.getElementById("contact-location").value,
      name: document.getElementById("contact-name").value,
      phone: document.getElementById("contact-phone").value,
      role: document.getElementById("contact-role").value,
      pickup: document.getElementById("contact-pickup").value,
      notes: document.getElementById("contact-notes").value
    }).then(function (data) {
      if (!data || !data.ok) return;
      if (data.warning) {
        warning.hidden = false;
        warning.textContent = data.warning;
      }
      editing = "";
      document.getElementById("contact-form").reset();
      document.getElementById("contact-save").textContent = "Add a contact";
      document.getElementById("contact-cancel").hidden = true;
      load();
    });
  });

  document.getElementById("contact-group").addEventListener("change", function () {
    showLocation(this.value);
  });

  if (!code()) return;
  post("check").then(function (data) {
    if (data && data.ok) load();
  }).catch(function () {});
})();
