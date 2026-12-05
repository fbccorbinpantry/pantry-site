/* Recipe cards are drawn here. The list of recipes comes from somewhere else.
   Right now that place is data/recipes.json. Later it can be a Google Drive
   folder. Change the loader, not the cards, when that happens. */

(function () {
  function isRecipe(item) {
    return !!(
      item &&
      typeof item.title === "string" &&
      item.title.trim() &&
      Array.isArray(item.ingredients) &&
      Array.isArray(item.steps)
    );
  }

  function safeImageSrc(path) {
    if (typeof path !== "string") return "";
    var src = path.trim();
    if (!src || src.indexOf("..") !== -1) return "";
    if (/^https?:\/\//i.test(src)) return src;
    if (src.charAt(0) === "/" && src.charAt(1) !== "/") return src;
    if (/^[A-Za-z0-9_./-]+$/.test(src)) return "/" + src;
    return "";
  }

  function addItems(parent, tag, values) {
    var list = document.createElement(tag);
    var count = 0;
    for (var i = 0; i < values.length; i++) {
      if (typeof values[i] !== "string" || !values[i].trim()) continue;
      var li = document.createElement("li");
      li.textContent = values[i].trim();
      list.appendChild(li);
      count++;
    }
    if (!count) return;
    parent.appendChild(list);
  }

  function buildCard(recipe) {
    var article = document.createElement("article");
    article.className = "recipe";

    var title = document.createElement("h2");
    title.textContent = recipe.title.trim();
    article.appendChild(title);

    var src = safeImageSrc(recipe.image);
    if (src) {
      var img = document.createElement("img");
      img.src = src;
      img.alt = recipe.title.trim();
      img.loading = "lazy";
      img.decoding = "async";
      article.appendChild(img);
    }

    if (recipe.ingredients.length) {
      var ingredientsHeading = document.createElement("h3");
      ingredientsHeading.textContent = "Ingredients";
      article.appendChild(ingredientsHeading);
      addItems(article, "ul", recipe.ingredients);
    }

    if (recipe.steps.length) {
      var stepsHeading = document.createElement("h3");
      stepsHeading.textContent = "Steps";
      article.appendChild(stepsHeading);
      addItems(article, "ol", recipe.steps);
    }

    return article;
  }

  function renderRecipeCards(recipes, listEl, statusEl) {
    var ready = [];
    if (Array.isArray(recipes)) {
      for (var i = 0; i < recipes.length; i++) {
        if (isRecipe(recipes[i])) ready.push(recipes[i]);
      }
    }

    listEl.textContent = "";
    if (!ready.length) {
      statusEl.hidden = false;
      return;
    }

    statusEl.hidden = true;
    for (var j = 0; j < ready.length; j++) {
      listEl.appendChild(buildCard(ready[j]));
    }
  }

  function loadRecipeData(url) {
    return fetch(url).then(function (response) {
      if (!response.ok) throw new Error("Could not load recipes");
      return response.json();
    }).then(function (data) {
      if (Array.isArray(data)) return data;
      if (data && Array.isArray(data.recipes)) return data.recipes;
      throw new Error("Recipes data was not a list");
    });
  }

  window.PantryRecipes = {
    loadRecipeData: loadRecipeData,
    renderRecipeCards: renderRecipeCards
  };

  var listEl = document.getElementById("recipe-list");
  var statusEl = document.getElementById("recipes-status");
  if (!listEl || !statusEl) return;

  loadRecipeData("/data/recipes.json").then(function (recipes) {
    renderRecipeCards(recipes, listEl, statusEl);
  }).catch(function () {
    statusEl.hidden = false;
    statusEl.setAttribute("aria-live", "polite");
    statusEl.textContent = "We could not load recipes right now. Please try again in a little while.";
  });
})();
