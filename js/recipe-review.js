/* Approve or reject a waiting recipe. The code is checked on the server. */
(function () {
  var KEY = "pantryVolunteerCode";
  var UNDO = "pantryRejectedRecipes";
  var app = document.getElementById("review-app");
  if (!app) return;
  var openId = "";

  function code() {
    try { return localStorage.getItem(KEY) || ""; } catch (err) { return ""; }
  }

  function rejected() {
    try { return JSON.parse(sessionStorage.getItem(UNDO) || "[]"); } catch (err) { return []; }
  }

  function remember(item) {
    var list = rejected().filter(function (row) { return row.id !== item.id; });
    list.push(item);
    try { sessionStorage.setItem(UNDO, JSON.stringify(list)); } catch (err) { /* this tab can still show it */ }
  }

  function forget(id) {
    try { sessionStorage.setItem(UNDO, JSON.stringify(rejected().filter(function (row) { return row.id !== id; }))); } catch (err) {}
  }

  function post(action, extra) {
    var body = new URLSearchParams();
    body.set("action", action);
    body.set("volunteer_code", code());
    body.set("device_id", window.pantryDeviceId ? pantryDeviceId() : "");
    body.set("website", "");
    Object.keys(extra || {}).forEach(function (key) { body.set(key, extra[key]); });
    return fetch(PANTRY_API, { method: "POST", body: body }).then(function (response) { return response.json(); });
  }

  function addText(parent, tag, text) {
    var el = document.createElement(tag);
    el.textContent = text;
    parent.appendChild(el);
    return el;
  }

  function showRecipe(recipe) {
    openId = recipe.id;
    document.getElementById("review-one").hidden = false;
    document.getElementById("review-title").textContent = recipe.title || "Recipe";
    document.getElementById("review-markdown").value = recipe.markdown || "";
    document.getElementById("review-fix").hidden = true;
    var ingredients = document.getElementById("review-ingredients");
    var steps = document.getElementById("review-steps");
    var credit = document.getElementById("review-credit");
    ingredients.textContent = "";
    steps.textContent = "";
    credit.textContent = "";
    var mode = "";
    String(recipe.markdown || "").split("\n").forEach(function (line) {
      var text = line.trim();
      if (!text || text.indexOf("# ") === 0) return;
      if (/^##\s*ingredient/i.test(text)) { mode = "in"; return; }
      if (/^##\s*step/i.test(text)) { mode = "step"; return; }
      if (text.indexOf("## ") === 0) { mode = ""; return; }
      if (text.indexOf("Original recipe:") === 0) { credit.textContent = text; return; }
      var bullet = text.replace(/^([-*]|\d+[.)])\s*/, "");
      if (mode === "in" && bullet) addText(ingredients, "li", bullet);
      if (mode === "step" && bullet) addText(steps, "li", bullet);
    });
  }

  function paintList(recipes) {
    var list = document.getElementById("review-list");
    list.textContent = "";
    document.getElementById("review-empty").hidden = recipes.length !== 0;
    recipes.forEach(function (recipe) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "button";
      button.textContent = recipe.title;
      button.addEventListener("click", function () {
        post("recipes_read", { id: recipe.id }).then(function (data) {
          if (data && data.ok) showRecipe(data);
        });
      });
      list.appendChild(button);
    });
  }

  function paintUndo() {
    var box = document.getElementById("review-undo");
    var heading = document.getElementById("review-rejected-heading");
    var items = rejected();
    if (heading) heading.hidden = items.length === 0;
    box.textContent = "";
    items.forEach(function (item) {
      var row = document.createElement("p");
      addText(row, "span", item.title || "Recipe");
      var button = document.createElement("button");
      button.type = "button";
      button.className = "button";
      button.textContent = "Undo";
      button.addEventListener("click", function () {
        post("recipes_undo", { id: item.id }).then(function (data) {
          if (!data || !data.ok) return;
          forget(item.id);
          paintUndo();
          load();
        });
      });
      row.appendChild(button);
      box.appendChild(row);
    });
  }

  function load() {
    return post("recipes_pending").then(function (data) {
      if (!data || !data.ok) return;
      document.getElementById("review-locked").hidden = true;
      app.hidden = false;
      paintList(data.recipes || []);
      paintUndo();
    });
  }

  document.getElementById("review-edit").addEventListener("click", function () {
    document.getElementById("review-fix").hidden = false;
  });

  document.getElementById("review-fix").addEventListener("submit", function (event) {
    event.preventDefault();
    post("recipes_edit", { id: openId, markdown: document.getElementById("review-markdown").value }).then(function (data) {
      if (!data || !data.ok) return;
      showRecipe({ id: openId, title: data.title, markdown: document.getElementById("review-markdown").value });
      load();
    });
  });

  document.getElementById("review-approve").addEventListener("click", function () {
    post("recipes_approve", { id: openId }).then(function (data) {
      if (!data || !data.ok) return;
      document.getElementById("review-one").hidden = true;
      openId = "";
      load();
    });
  });

  document.getElementById("review-reject").addEventListener("click", function () {
    if (!window.confirm("Are you sure?")) return;
    var title = document.getElementById("review-title").textContent;
    post("recipes_reject", { id: openId }).then(function (data) {
      if (!data || !data.ok) return;
      remember({ id: openId, title: title });
      document.getElementById("review-one").hidden = true;
      openId = "";
      load();
    });
  });

  if (!code()) return;
  post("check").then(function (data) {
    if (data && data.ok) load();
  }).catch(function () {});
})();
