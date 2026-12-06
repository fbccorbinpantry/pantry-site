/* Public meats list. No volunteer code here. */
(function () {
  var note = document.getElementById("meats-note");
  var list = document.getElementById("meats-list");
  if (!note || !list) return;

  function showClosed() {
    note.textContent = "The list goes up at 11:50 on open days.";
    list.textContent = "";
  }

  function showItems(items) {
    note.textContent = "While supplies last.";
    list.textContent = "";
    (items || []).forEach(function (item) {
      var li = document.createElement("li");
      if (item.out) {
        var struck = document.createElement("s");
        struck.textContent = item.name;
        li.appendChild(struck);
        li.appendChild(document.createTextNode(" Out"));
      } else {
        li.textContent = item.name;
      }
      list.appendChild(li);
    });
  }

  function paint(data) {
    if (!data || data.windowOpen !== true || !Array.isArray(data.items)) {
      showClosed();
      return;
    }
    showItems(data.items);
  }

  function load() {
    var direct = (typeof PANTRY_API === "string" ? PANTRY_API : "") + "?action=meats_public";
    return fetch("/api/meats").then(function (response) { return response.json(); }).then(function (data) {
      if (!data || data.ok !== true) throw new Error("bad");
      return data;
    }).catch(function () {
      return fetch(direct).then(function (response) { return response.json(); });
    });
  }

  load().then(paint).catch(showClosed);
  setInterval(function () {
    load().then(paint).catch(function () { /* keep the list we have */ });
  }, 60000);
})();
