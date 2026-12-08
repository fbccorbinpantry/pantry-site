/* Volunteer editor for More help links. The code is checked on the server. */
(function () {
  var KEY = "pantryVolunteerCode";
  var TOPICS = [
    ["food", "Food"], ["bills", "Bills"], ["housing", "Housing"], ["health", "Health"],
    ["jobs", "Jobs"], ["family", "Family"], ["seniors", "Seniors"],
    ["veterans", "Veterans and disability"], ["legal", "Legal help"],
    ["crisis", "Crisis help"], ["pets", "Pets"], ["other", "Other programs"]
  ];
  var app = document.getElementById("links-app");
  var locked = document.getElementById("links-locked");
  if (!app) return;
  var topic = "all";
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

  function showError(message) {
    var slot = document.getElementById("link-error");
    slot.hidden = !message;
    slot.textContent = message || "";
  }

  function countiesOf(entry) {
    return (entry.counties || ["all"]).join(" ");
  }

  function card(entry, removed) {
    var box = document.createElement("article");
    box.className = "help-card";
    var title = document.createElement("h3");
    title.textContent = entry.name;
    box.appendChild(title);
    var text = document.createElement("p");
    text.textContent = entry.text || "";
    box.appendChild(text);
    if (!removed) {
      var edit = document.createElement("button");
      edit.type = "button";
      edit.className = "button";
      edit.textContent = "Edit";
      edit.addEventListener("click", function () { openForm(entry); });
      var del = document.createElement("button");
      del.type = "button";
      del.className = "button button-secondary";
      del.textContent = "Delete";
      del.addEventListener("click", function () {
        if (!window.confirm("Remove this link? You can undo this later.")) return;
        post("links_remove", { id: entry.id }).then(load);
      });
      box.appendChild(edit);
      box.appendChild(del);
    } else {
      var undo = document.createElement("button");
      undo.type = "button";
      undo.className = "button";
      undo.textContent = "Undo";
      undo.addEventListener("click", function () {
        post("links_undo", { id: entry.id }).then(load);
      });
      box.appendChild(undo);
    }
    return box;
  }

  function paint(data) {
    var list = document.getElementById("link-cards");
    var gone = document.getElementById("removed-cards");
    list.textContent = "";
    gone.textContent = "";
    (data.links || []).forEach(function (entry) {
      if (topic !== "all" && entry.topic !== topic) return;
      list.appendChild(card(entry, false));
    });
    (data.removed || []).forEach(function (entry) { gone.appendChild(card(entry, true)); });
  }

  function load() {
    return post("links_state").then(function (data) {
      if (!data || !data.ok) {
        locked.hidden = false;
        app.hidden = true;
        return;
      }
      locked.hidden = true;
      app.hidden = false;
      paint(data);
    }).catch(function () {
      showError("The link list is not ready yet. A leader still needs to update the form script.");
    });
  }

  function fillTopics() {
    var select = document.getElementById("link-topic");
    TOPICS.forEach(function (item) {
      var option = document.createElement("option");
      option.value = item[0];
      option.textContent = item[1];
      select.appendChild(option);
      var button = document.createElement("button");
      button.type = "button";
      button.textContent = item[1];
      button.setAttribute("data-topic", item[0]);
      document.getElementById("topic-filter").appendChild(button);
    });
    var all = document.createElement("button");
    all.type = "button";
    all.textContent = "All";
    all.setAttribute("data-topic", "all");
    document.getElementById("topic-filter").insertBefore(all, document.getElementById("topic-filter").firstChild);
  }

  function openForm(entry) {
    editing = entry && entry.id ? entry.id : "";
    document.getElementById("check-link").hidden = false;
    document.getElementById("link-name").value = entry ? entry.name : "";
    document.getElementById("link-text").value = entry ? entry.text : "";
    document.getElementById("link-phones").value = entry && entry.phones ? entry.phones.map(function (item) {
      return typeof item === "string" ? item : item.number;
    }).join(", ") : "";
    document.getElementById("link-site").value = entry && entry.links && entry.links[0] ? entry.links[0].href : "";
    document.getElementById("link-topic").value = entry && entry.topic ? entry.topic : "other";
    var chosen = entry ? countiesOf(entry).split(" ") : ["all"];
    document.querySelectorAll("#check-link input[name=county]").forEach(function (input) {
      input.checked = chosen.indexOf(input.value) !== -1;
    });
    document.getElementById("link-name").focus();
    var note = document.getElementById("link-ai-note");
    if (note) note.hidden = !(entry && entry.fromHelper);
  }

  document.getElementById("topic-filter").addEventListener("click", function (event) {
    var button = event.target.closest ? event.target.closest("button") : null;
    if (!button) return;
    topic = button.getAttribute("data-topic");
    load();
  });

  document.getElementById("add-link").addEventListener("submit", function (event) {
    event.preventDefault();
    showError("");
    post("links_draft", { url: document.getElementById("link-url").value }).then(function (data) {
      if (data && data.blocked) {
        showError(data.error);
        document.getElementById("check-link").hidden = true;
        return;
      }
      if (!data || !data.ok) {
        showError((data && data.error) || "The helper could not read that page. You can type the listing yourself.");
        openForm({ links: [{ href: document.getElementById("link-url").value, label: "Website" }], counties: ["all"] });
        return;
      }
      openForm({
        fromHelper: true,
        name: data.draft.name,
        text: data.draft.text,
        phones: String(data.draft.phones || "").split(",").map(function (item) { return item.trim(); }).filter(Boolean),
        links: [{ href: data.draft.website, label: "Website" }],
        topic: data.draft.topic,
        counties: String(data.draft.counties || "all").split(/\s+/)
      });
    }).catch(function () {
      showError("The helper could not read that page. You can type the listing yourself.");
      openForm({ links: [{ href: document.getElementById("link-url").value, label: "Website" }], counties: ["all"] });
    });
  });

  document.getElementById("type-link").addEventListener("click", function () {
    showError("");
    document.getElementById("link-url").value = "";
    openForm(null);
  });

  document.getElementById("link-cancel").addEventListener("click", function () {
    editing = "";
    document.getElementById("check-link").hidden = true;
  });

  document.getElementById("check-link").addEventListener("submit", function (event) {
    event.preventDefault();
    var counties = [];
    document.querySelectorAll("#check-link input[name=county]:checked").forEach(function (input) {
      counties.push(input.value);
    });
    post("links_save", {
      id: editing,
      confirm: editing ? "edit" : "add",
      name: document.getElementById("link-name").value,
      text: document.getElementById("link-text").value,
      phones: document.getElementById("link-phones").value,
      website: document.getElementById("link-site").value,
      topic: document.getElementById("link-topic").value,
      counties: counties.join(" ") || "all"
    }).then(function (data) {
      if (data && data.blocked) {
        showError(data.error);
        return;
      }
      if (!data || !data.ok) {
        showError((data && data.error) || "Try again.");
        return;
      }
      document.getElementById("check-link").hidden = true;
      document.getElementById("link-url").value = "";
      editing = "";
      load();
    });
  });

  fillTopics();
  if (!code()) return;
  post("check").then(function (data) {
    if (data && data.ok) load();
  }).catch(function () {});
})();
