/* Add a recipe. The server checks the volunteer code. */
(function () {
  var KEY = "pantryVolunteerCode";
  var app = document.getElementById("recipe-app");
  if (!app) return;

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
    var slot = document.getElementById("recipe-error");
    slot.hidden = !message;
    slot.textContent = message || "";
  }

  function showPreview(markdown) {
    document.getElementById("recipe-preview").hidden = false;
    document.getElementById("recipe-markdown").value = markdown;
    document.getElementById("recipe-markdown").focus();
  }

  function readFile(file) {
    return new Promise(function (resolve, reject) {
      if (file.size > 700000) {
        reject(new Error("That file is too big. Try a smaller photo or paste the words."));
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        var text = String(reader.result || "");
        var comma = text.indexOf(",");
        resolve({ mime: file.type || "application/octet-stream", file: comma === -1 ? text : text.slice(comma + 1) });
      };
      reader.onerror = function () { reject(new Error("That file did not open.")); };
      reader.readAsDataURL(file);
    });
  }

  document.getElementById("recipe-form").addEventListener("submit", function (event) {
    event.preventDefault();
    showError("");
    var url = document.getElementById("recipe-url").value.trim();
    var text = document.getElementById("recipe-text").value;
    var file = document.getElementById("recipe-file").files[0];
    var send = function (extra) {
      post("recipes_draft", extra).then(function (data) {
        if (!data || !data.ok) {
          showError((data && data.error) || "That did not look like a recipe.");
          return;
        }
        showPreview(data.markdown);
      }).catch(function () { showError("The recipe tool is not ready yet."); });
    };
    if (file) {
      readFile(file).then(function (packed) { send(packed); }).catch(function (error) { showError(error.message); });
      return;
    }
    send(url ? { url: url } : { text: text });
  });

  document.getElementById("recipe-cancel").addEventListener("click", function () {
    document.getElementById("recipe-preview").hidden = true;
  });

  document.getElementById("recipe-preview").addEventListener("submit", function (event) {
    event.preventDefault();
    post("recipes_save", { markdown: document.getElementById("recipe-markdown").value }).then(function (data) {
      if (!data || !data.ok) {
        showError((data && data.error) || "Try again.");
        return;
      }
      var slot = document.getElementById("recipe-saved");
      slot.hidden = false;
      slot.textContent = "Saved for review. A leader moves it into the recipe folder when it is ready.";
      document.getElementById("recipe-preview").hidden = true;
    });
  });

  if (!code()) return;
  post("check").then(function (data) {
    if (!data || !data.ok) return;
    document.getElementById("recipe-locked").hidden = true;
    app.hidden = false;
  }).catch(function () {});
})();
