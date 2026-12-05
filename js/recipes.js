/* Recipes come from the Apps Script feed (see docs/recipes-api.md).
   The feed address lives in js/config.js as PANTRY_API.
   If it is still the placeholder, the page uses data/recipes.json. */

var RECIPES_API = typeof PANTRY_API === "string" ? PANTRY_API : "RECIPES_API_URL_HERE";
var RECIPES_API_PLACEHOLDER = typeof PANTRY_API_PLACEHOLDER === "string" ? PANTRY_API_PLACEHOLDER : "RECIPES_API_URL_HERE";

(function () {
  var LIST_KEY = "pantryRecipes:list";
  var IMAGE_KEY = "pantryRecipes:images";
  var LIST_TTL = 30 * 60 * 1000;
  var IMAGE_BUDGET = 200 * 1024;
  var TILE_COLORS = ["#14532d", "#1e3a8a", "#7f1d1d", "#3f3f46", "#134e4a", "#581c87"];

  function safeHttpUrl(url) {
    if (typeof url !== "string") return "";
    var value = url.trim();
    if (!/^https?:\/\//i.test(value)) return "";
    return value;
  }

  function readStore(key, ttl) {
    try {
      var raw = sessionStorage.getItem(key);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.ts !== "number") return null;
      if (ttl && Date.now() - parsed.ts > ttl) return null;
      return parsed.value;
    } catch (error) {
      return null;
    }
  }

  function writeStore(key, value) {
    try {
      sessionStorage.setItem(key, JSON.stringify({ ts: Date.now(), value: value }));
    } catch (error) {
      /* private mode or a full quota */
    }
  }

  function fetchJson(url) {
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = setTimeout(function () {
      if (controller) controller.abort();
    }, 10000);
    var options = { method: "GET" };
    if (controller) options.signal = controller.signal;
    return fetch(url, options).then(function (response) {
      if (!response.ok) throw new Error("bad response");
      return response.json();
    }).then(function (data) {
      clearTimeout(timer);
      return data;
    }, function (error) {
      clearTimeout(timer);
      throw error;
    });
  }

  function usesPlaceholder() {
    return !RECIPES_API || RECIPES_API === RECIPES_API_PLACEHOLDER;
  }

  function loadRecipeData(url) {
    return fetchJson(url).then(function (data) {
      if (Array.isArray(data)) return data;
      if (data && Array.isArray(data.recipes)) return data.recipes;
      throw new Error("Recipes data was not a list");
    });
  }

  function loadRecipeList(force) {
    if (!force) {
      var cached = readStore(LIST_KEY, LIST_TTL);
      if (Array.isArray(cached)) return Promise.resolve(cached);
    }
    if (usesPlaceholder()) {
      return loadRecipeData("/data/recipes.json").then(function (list) {
        writeStore(LIST_KEY, list);
        return list;
      });
    }
    return fetchJson(RECIPES_API + "?recipes=list").then(function (data) {
      if (!Array.isArray(data)) throw new Error("Recipes data was not a list");
      writeStore(LIST_KEY, data);
      return data;
    });
  }

  function hashSlug(slug) {
    var total = 0;
    var text = String(slug || "");
    for (var i = 0; i < text.length; i++) total = (total * 31 + text.charCodeAt(i)) >>> 0;
    return total;
  }

  function firstLetter(title) {
    var match = String(title || "").match(/[A-Za-z0-9]/);
    return match ? match[0].toUpperCase() : "";
  }

  function sourceInfo(source) {
    if (!source || typeof source !== "object") return null;
    var url = safeHttpUrl(source.url);
    var name = typeof source.name === "string" ? source.name.trim() : "";
    if (!name && url) {
      try {
        name = new URL(url).hostname.replace(/^www\./, "");
      } catch (error) {
        name = "";
      }
    }
    if (!name) return null;
    return { name: name, url: url };
  }

  function potIcon() {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 64 64");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var body = document.createElementNS("http://www.w3.org/2000/svg", "path");
    body.setAttribute("d", "M14 26h36v6a18 18 0 0 1-36 0v-6z");
    body.setAttribute("fill", "none");
    body.setAttribute("stroke", "currentColor");
    body.setAttribute("stroke-width", "4");
    var lid = document.createElementNS("http://www.w3.org/2000/svg", "path");
    lid.setAttribute("d", "M12 26h40M32 14v8M22 18h20");
    lid.setAttribute("fill", "none");
    lid.setAttribute("stroke", "currentColor");
    lid.setAttribute("stroke-width", "4");
    lid.setAttribute("stroke-linecap", "round");
    svg.appendChild(body);
    svg.appendChild(lid);
    return svg;
  }

  function rememberImage(slug, payload) {
    var packed = JSON.stringify(payload);
    if (packed.length > IMAGE_BUDGET) return;
    var store = readStore(IMAGE_KEY, LIST_TTL) || { total: 0, items: {} };
    if (!store.items) store.items = {};
    if (store.items[slug]) return;
    if ((store.total || 0) + packed.length > IMAGE_BUDGET) return;
    store.items[slug] = payload;
    store.total = (store.total || 0) + packed.length;
    writeStore(IMAGE_KEY, store);
  }

  function cachedImage(slug) {
    var store = readStore(IMAGE_KEY, LIST_TTL);
    if (!store || !store.items) return null;
    return store.items[slug] || null;
  }

  function usableImage(payload) {
    if (!payload || payload.error) return false;
    if (typeof payload.mime !== "string" || typeof payload.data !== "string") return false;
    if (!/^image\/[a-z0-9.+-]+$/i.test(payload.mime)) return false;
    if (!/^[A-Za-z0-9+/=]+$/.test(payload.data)) return false;
    return true;
  }

  function showCardImage(card, payload) {
    if (!usableImage(payload)) return;
    var img = card.querySelector("img");
    var tile = card.querySelector(".recipe-tile");
    if (!img) return;
    img.src = "data:" + payload.mime + ";base64," + payload.data;
    img.hidden = false;
    if (tile) tile.hidden = true;
  }

  function loadCardImage(card) {
    var slug = card.getAttribute("data-slug");
    if (!slug || card.getAttribute("data-image-state") === "done") return;
    card.setAttribute("data-image-state", "done");
    var saved = cachedImage(slug);
    if (saved) {
      showCardImage(card, saved);
      return;
    }
    if (usesPlaceholder()) return;
    fetchJson(RECIPES_API + "?img=" + encodeURIComponent(slug)).then(function (payload) {
      if (!usableImage(payload)) return;
      rememberImage(slug, payload);
      showCardImage(card, payload);
    }).catch(function () {
      /* keep the colored tile */
    });
  }

  function watchCardImages(listEl) {
    var cards = listEl.querySelectorAll("[data-has-image='true']");
    if (!cards.length) return;
    if (typeof IntersectionObserver !== "function") {
      for (var i = 0; i < cards.length; i++) loadCardImage(cards[i]);
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      for (var n = 0; n < entries.length; n++) {
        if (!entries[n].isIntersecting) continue;
        observer.unobserve(entries[n].target);
        loadCardImage(entries[n].target);
      }
    });
    for (var j = 0; j < cards.length; j++) observer.observe(cards[j]);
  }

  function renderRecipeCards(recipes, listEl, statusEl) {
    listEl.textContent = "";
    var ready = [];
    if (Array.isArray(recipes)) {
      for (var i = 0; i < recipes.length; i++) {
        var item = recipes[i];
        if (!item || typeof item.title !== "string" || !item.title.trim()) continue;
        if (typeof item.slug !== "string" || !item.slug.trim()) continue;
        ready.push(item);
      }
    }
    if (!ready.length) {
      showStatus(statusEl, "Recipes coming soon. Please check back later.", false);
      return;
    }
    statusEl.hidden = true;
    statusEl.textContent = "";
    for (var n = 0; n < ready.length; n++) listEl.appendChild(buildCard(ready[n]));
    watchCardImages(listEl);
  }

  function buildCard(recipe) {
    var slug = recipe.slug.trim();
    var link = document.createElement("a");
    link.className = "recipe-card";
    link.href = "/recipe?r=" + encodeURIComponent(slug);
    link.setAttribute("data-slug", slug);
    if (recipe.hasImage) link.setAttribute("data-has-image", "true");

    var media = document.createElement("span");
    media.className = "recipe-media";
    var color = TILE_COLORS[hashSlug(slug) % TILE_COLORS.length];
    var tile = document.createElement("span");
    tile.className = "recipe-tile";
    tile.style.background = color;
    tile.style.color = "#ffffff";
    var letter = firstLetter(recipe.title);
    if (letter) tile.textContent = letter;
    else tile.appendChild(potIcon());
    media.appendChild(tile);
    var img = document.createElement("img");
    img.alt = "";
    img.hidden = true;
    media.appendChild(img);
    link.appendChild(media);

    var title = document.createElement("h2");
    title.textContent = recipe.title.trim();
    link.appendChild(title);

    if (typeof recipe.summary === "string" && recipe.summary.trim()) {
      var summary = document.createElement("p");
      summary.className = "recipe-summary";
      summary.textContent = recipe.summary.trim();
      link.appendChild(summary);
    }

    var credit = sourceInfo(recipe.source);
    if (credit) {
      var line = document.createElement("p");
      line.className = "recipe-credit";
      line.textContent = "Adapted from " + credit.name;
      link.appendChild(line);
    }
    return link;
  }

  function showStatus(statusEl, text, withRetry) {
    statusEl.hidden = false;
    statusEl.textContent = "";
    var paragraph = document.createElement("p");
    paragraph.textContent = text;
    statusEl.appendChild(paragraph);
    if (!withRetry) return;
    var button = document.createElement("button");
    button.type = "button";
    button.className = "button";
    button.textContent = "Try again";
    button.addEventListener("click", function () {
      loadAndRender(true);
    });
    statusEl.appendChild(button);
  }

  function loadAndRender(force) {
    var listEl = document.getElementById("recipe-list");
    var statusEl = document.getElementById("recipes-status");
    if (!listEl || !statusEl) return;
    showStatus(statusEl, "Loading recipes…", false);
    listEl.textContent = "";
    loadRecipeList(force).then(function (recipes) {
      renderRecipeCards(recipes, listEl, statusEl);
    }).catch(function () {
      listEl.textContent = "";
      showStatus(statusEl, "We couldn't load recipes right now. Please try again later.", true);
    });
  }

  function factParts(recipe) {
    var parts = [];
    if (typeof recipe.servings === "string" && recipe.servings.trim()) parts.push("Serves " + recipe.servings.trim());
    var time = recipe.time && typeof recipe.time === "object" ? recipe.time : {};
    var labels = [
      ["prep", "Prep"],
      ["cook", "Cook"],
      ["total", "Total"],
      ["soak", "Soak"],
      ["rest", "Rest"],
      ["chill", "Chill"],
      ["bake", "Bake"],
      ["inactive", "Inactive"]
    ];
    for (var i = 0; i < labels.length; i++) {
      var value = time[labels[i][0]];
      if (typeof value === "string" && value.trim()) parts.push(labels[i][1] + " " + value.trim());
    }
    if (typeof recipe.method === "string" && recipe.method.trim()) parts.push(recipe.method.trim());
    return parts;
  }

  function checkedIndexes(slug) {
    var saved = readStore("pantryRecipes:checks:" + slug);
    return Array.isArray(saved) ? saved : [];
  }

  function saveChecks(slug, article) {
    var boxes = article.querySelectorAll(".ingredient input");
    var picked = [];
    for (var i = 0; i < boxes.length; i++) {
      if (boxes[i].checked) picked.push(Number(boxes[i].getAttribute("data-index")));
    }
    writeStore("pantryRecipes:checks:" + slug, picked);
  }

  function addIngredient(list, text, index, slug, checked) {
    var item = document.createElement("li");
    item.className = "ingredient";
    var box = document.createElement("input");
    box.type = "checkbox";
    box.id = "ing-" + index;
    box.setAttribute("data-index", String(index));
    if (checked) box.checked = true;
    box.addEventListener("change", function () {
      saveChecks(slug, list.closest("article") || list);
    });
    var label = document.createElement("label");
    label.htmlFor = box.id;
    label.textContent = text;
    item.appendChild(box);
    item.appendChild(label);
    list.appendChild(item);
  }

  function renderRecipe(article, recipe) {
    var slug = typeof recipe.slug === "string" ? recipe.slug : "";
    article.hidden = false;
    article.textContent = "";
    if (typeof recipe.title === "string" && recipe.title.trim()) {
      var heading = document.createElement("h1");
      heading.textContent = recipe.title.trim();
      article.appendChild(heading);
      document.title = recipe.title.trim() + " – First Baptist Food Pantry";
    }
    if (typeof recipe.summary === "string" && recipe.summary.trim()) {
      var summary = document.createElement("p");
      summary.className = "recipe-summary";
      summary.textContent = recipe.summary.trim();
      article.appendChild(summary);
    }
    var facts = factParts(recipe);
    if (facts.length) {
      var row = document.createElement("p");
      row.className = "recipe-facts";
      row.textContent = facts.join(" · ");
      article.appendChild(row);
    }
    if (recipe.hasImage) {
      var frame = document.createElement("div");
      frame.className = "recipe-photo";
      frame.hidden = true;
      var photo = document.createElement("img");
      photo.alt = "";
      frame.appendChild(photo);
      article.appendChild(frame);
      var saved = cachedImage(slug);
      var apply = function (payload) {
        if (!usableImage(payload)) {
          frame.remove();
          return;
        }
        photo.src = "data:" + payload.mime + ";base64," + payload.data;
        frame.hidden = false;
      };
      if (saved) apply(saved);
      else if (!usesPlaceholder()) {
        fetchJson(RECIPES_API + "?img=" + encodeURIComponent(slug)).then(function (payload) {
          if (usableImage(payload)) rememberImage(slug, payload);
          apply(payload);
        }).catch(function () {
          frame.remove();
        });
      } else frame.remove();
    }

    var ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
    if (ingredients.length) {
      var ingHeading = document.createElement("h2");
      ingHeading.textContent = "Ingredients";
      article.appendChild(ingHeading);
      var list = document.createElement("ul");
      list.className = "ingredient-list";
      var checks = checkedIndexes(slug);
      for (var i = 0; i < ingredients.length; i++) {
        if (typeof ingredients[i] !== "string" || !ingredients[i].trim()) continue;
        var line = ingredients[i].trim();
        if (line.charAt(line.length - 1) === ":") {
          var group = document.createElement("li");
          group.className = "ingredient-group";
          group.textContent = line;
          list.appendChild(group);
        } else {
          addIngredient(list, line, i, slug, checks.indexOf(i) !== -1);
        }
      }
      article.appendChild(list);
    }

    var steps = Array.isArray(recipe.steps) ? recipe.steps : [];
    if (steps.length) {
      var stepHeading = document.createElement("h2");
      stepHeading.textContent = "Steps";
      article.appendChild(stepHeading);
      var ordered = document.createElement("ol");
      ordered.className = "recipe-steps";
      for (var s = 0; s < steps.length; s++) {
        if (typeof steps[s] !== "string" || !steps[s].trim()) continue;
        var stepText = steps[s].trim();
        if (stepText.charAt(stepText.length - 1) === ":") {
          var stepGroup = document.createElement("li");
          stepGroup.className = "step-group";
          stepGroup.textContent = stepText;
          ordered.appendChild(stepGroup);
        } else {
          var step = document.createElement("li");
          step.textContent = stepText;
          ordered.appendChild(step);
        }
      }
      article.appendChild(ordered);
    }

    var notes = Array.isArray(recipe.notes) ? recipe.notes : [];
    var noteLines = [];
    for (var k = 0; k < notes.length; k++) {
      if (typeof notes[k] === "string" && notes[k].trim()) noteLines.push(notes[k].trim());
    }
    if (noteLines.length) {
      var noteBox = document.createElement("aside");
      noteBox.className = "good-to-know";
      var noteHeading = document.createElement("h2");
      noteHeading.textContent = "Good to know";
      noteBox.appendChild(noteHeading);
      var noteList = document.createElement("ul");
      for (var m = 0; m < noteLines.length; m++) {
        var noteItem = document.createElement("li");
        noteItem.textContent = noteLines[m];
        noteList.appendChild(noteItem);
      }
      noteBox.appendChild(noteList);
      article.appendChild(noteBox);
    }

    var credit = sourceInfo(recipe.source);
    if (credit) {
      var creditLine = document.createElement("p");
      creditLine.className = "recipe-credit";
      creditLine.appendChild(document.createTextNode("Adapted from "));
      if (credit.url) {
        var anchor = document.createElement("a");
        anchor.href = credit.url;
        anchor.target = "_blank";
        anchor.rel = "noopener";
        anchor.textContent = credit.name;
        var hint = document.createElement("span");
        hint.className = "visually-hidden";
        hint.textContent = " (opens in a new tab)";
        anchor.appendChild(hint);
        creditLine.appendChild(anchor);
      } else {
        creditLine.appendChild(document.createTextNode(credit.name));
      }
      article.appendChild(creditLine);
    }

    var print = document.createElement("button");
    print.type = "button";
    print.className = "button no-print";
    print.textContent = "Print";
    print.addEventListener("click", function () {
      window.print();
    });
    article.appendChild(print);
  }

  function showRecipeMessage(text) {
    var status = document.getElementById("recipe-status");
    var article = document.getElementById("recipe-article");
    if (article) {
      article.hidden = true;
      article.textContent = "";
    }
    if (!status) return;
    status.hidden = false;
    status.textContent = "";
    var paragraph = document.createElement("p");
    paragraph.textContent = text;
    status.appendChild(paragraph);
    var back = document.createElement("p");
    var link = document.createElement("a");
    link.className = "stack-link";
    link.href = "/recipes";
    link.textContent = "← All recipes";
    back.appendChild(link);
    status.appendChild(back);
  }

  function loadRecipePage() {
    var article = document.getElementById("recipe-article");
    var status = document.getElementById("recipe-status");
    if (!article || !status) return;
    var slug = "";
    try {
      slug = new URLSearchParams(window.location.search).get("r") || "";
    } catch (error) {
      slug = "";
    }
    slug = slug.trim();
    if (!slug) {
      showRecipeMessage("We couldn't find that recipe.");
      return;
    }
    var cachedList = readStore(LIST_KEY, LIST_TTL);
    if (Array.isArray(cachedList)) {
      for (var i = 0; i < cachedList.length; i++) {
        if (cachedList[i] && cachedList[i].slug === slug && typeof cachedList[i].title === "string") {
          article.hidden = false;
          var early = document.createElement("h1");
          early.textContent = cachedList[i].title.trim();
          article.textContent = "";
          article.appendChild(early);
          document.title = cachedList[i].title.trim() + " – First Baptist Food Pantry";
          break;
        }
      }
    }
    var request = usesPlaceholder()
      ? Promise.reject(new Error("no feed"))
      : fetchJson(RECIPES_API + "?recipe=" + encodeURIComponent(slug));
    request.then(function (recipe) {
      if (!recipe || recipe.error || typeof recipe.title !== "string" || !recipe.title.trim()) {
        showRecipeMessage("We couldn't find that recipe.");
        return;
      }
      status.hidden = true;
      status.textContent = "";
      renderRecipe(article, recipe);
    }).catch(function () {
      showRecipeMessage("We couldn't find that recipe.");
    });
  }

  window.PantryRecipes = {
    RECIPES_API: RECIPES_API,
    safeHttpUrl: safeHttpUrl,
    loadRecipeData: loadRecipeData,
    loadRecipeList: loadRecipeList,
    renderRecipeCards: renderRecipeCards,
    renderRecipe: renderRecipe
  };

  if (document.getElementById("recipe-list")) loadAndRender(false);
  if (document.getElementById("recipe-article")) loadRecipePage();
})();
