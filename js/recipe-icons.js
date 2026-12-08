/* Ingredient icons for recipes that have no photo.
   Volunteers: to force an icon, add a line in the recipe file:
   Icon: chicken
   Names: chicken, turkey, cow, pig, fish, beans, greens, potato, rice,
   pasta, egg, corn, carrot, apple, bread, cupcake, pot.
   The list below is the keyword map. The first match wins.
   Title is checked first, then ingredients, then the summary. */

(function () {
  var NS = "http://www.w3.org/2000/svg";

  var KEYWORDS = [
    { name: "chicken", words: ["chicken", "poultry", "hen"] },
    { name: "turkey", words: ["turkey", "duck"] },
    { name: "pig", words: ["pork", "bacon", "sausage", "chorizo", "kielbasa", "bratwurst", "ham", "ribs"] },
    { name: "cow", words: ["oxtail", "ground beef", "hamburger", "meatball", "meatloaf", "brisket", "steak", "beef", "roast"] },
    { name: "fish", words: ["catfish", "salmon", "tuna", "tilapia", "trout", "cod", "shrimp", "prawn", "crawfish", "crab", "scallop", "fish"] },
    { name: "beans", words: ["lentil", "chickpea", "black-eyed pea", "pinto", "kidney bean", "lima bean", "bean", "pea"] },
    { name: "greens", words: ["collard", "cabbage", "kale", "spinach", "broccoli", "lettuce", "greens"] },
    { name: "potato", words: ["sweet potato", "potato", "yam"] },
    { name: "rice", words: ["oatmeal", "oats", "barley", "quinoa", "rice", "grain"] },
    { name: "pasta", words: ["spaghetti", "macaroni", "noodle", "pasta"] },
    { name: "egg", words: ["egg"] },
    { name: "corn", words: ["corn"] },
    { name: "carrot", words: ["carrot", "broccoli", "okra", "squash", "zucchini", "tomato", "cucumber", "beet", "turnip", "vegetable", "veggie"] },
    { name: "apple", words: ["apple", "peach", "banana", "fruit"] },
    { name: "bread", words: ["cornbread", "biscuit", "bread", "roll"] }
  ];

  var DESSERT_WORDS = ["frosting", "icing", "buttercream", "cupcake", "cookie", "brownie", "cobbler", "pudding", "dessert", "fudge", "cake", "pie"];

  var ALIASES = {
    beef: "cow",
    oxtail: "cow",
    pork: "pig",
    ham: "pig",
    bacon: "pig",
    tuna: "fish",
    salmon: "fish",
    catfish: "fish",
    lentil: "beans",
    lentils: "beans",
    collard: "greens",
    collards: "greens",
    cabbage: "greens",
    kale: "greens",
    spinach: "greens",
    potatoes: "potato",
    grain: "rice",
    grains: "rice",
    noodles: "pasta",
    eggs: "egg",
    carrots: "carrot",
    veggies: "carrot",
    vegetables: "carrot",
    fruit: "apple",
    biscuits: "bread",
    cake: "cupcake",
    frosting: "cupcake",
    cookie: "cupcake",
    cookies: "cupcake",
    dessert: "cupcake",
    cooking: "pot"
  };

  function node(tag, attrs) {
    var el = document.createElementNS(NS, tag);
    var keys = Object.keys(attrs);
    for (var i = 0; i < keys.length; i++) el.setAttribute(keys[i], attrs[keys[i]]);
    return el;
  }

  function shape(tag, attrs) {
    if (!attrs.fill) attrs.fill = "none";
    if (!attrs.stroke) attrs.stroke = "#974c8a";
    if (!attrs["stroke-width"]) attrs["stroke-width"] = "2.5";
    attrs["stroke-linejoin"] = "round";
    attrs["stroke-linecap"] = "round";
    return node(tag, attrs);
  }

  function svg(parts) {
    var root = node("svg", { viewBox: "0 0 64 64", "aria-hidden": "true", focusable: "false" });
    for (var i = 0; i < parts.length; i++) root.appendChild(parts[i]);
    return root;
  }

  function chicken() {
    return svg([
      shape("ellipse", { cx: "28", cy: "40", rx: "16", ry: "13", fill: "#F6F1E4" }),
      shape("circle", { cx: "46", cy: "28", r: "9", fill: "#F6F1E4" }),
      shape("path", { d: "M40 18c2-6 8-7 9-2-3 1-5 3-6 5", fill: "#C44536" }),
      shape("path", { d: "M54 26l8 3-8 4z", fill: "#E8C36A" }),
      shape("circle", { cx: "49", cy: "27", r: "1.3", fill: "#974c8a", stroke: "none" }),
      shape("ellipse", { cx: "22", cy: "38", rx: "7", ry: "5", fill: "#E8C36A" }),
      shape("path", { d: "M18 48c-2 6 2 8 5 7M30 50c0 6 4 8 6 6" })
    ]);
  }

  function turkey() {
    return svg([
      shape("path", { d: "M30 34c-14-4-20-20-10-26 4 8 6 16 6 24", fill: "#C44536" }),
      shape("path", { d: "M32 32c-8-14-4-26 6-26-2 8-2 16-1 24", fill: "#E8C36A" }),
      shape("path", { d: "M34 34c-2-16 8-24 14-20-4 6-6 12-6 18", fill: "#8B5E3C" }),
      shape("ellipse", { cx: "30", cy: "42", rx: "14", ry: "12", fill: "#F6F1E4" }),
      shape("circle", { cx: "46", cy: "32", r: "8", fill: "#F6F1E4" }),
      shape("path", { d: "M52 30l8 2-7 4z", fill: "#E8C36A" }),
      shape("circle", { cx: "48", cy: "31", r: "1.2", fill: "#974c8a", stroke: "none" })
    ]);
  }

  function cow() {
    return svg([
      shape("path", { d: "M14 22c-2-10 6-12 8-6", fill: "#E8C36A" }),
      shape("path", { d: "M50 22c2-10-6-12-8-6", fill: "#E8C36A" }),
      shape("ellipse", { cx: "32", cy: "36", rx: "16", ry: "14", fill: "#F6F1E4" }),
      shape("ellipse", { cx: "14", cy: "36", rx: "6", ry: "4", fill: "#F3C1B8" }),
      shape("ellipse", { cx: "50", cy: "36", rx: "6", ry: "4", fill: "#F3C1B8" }),
      shape("ellipse", { cx: "32", cy: "44", rx: "9", ry: "7", fill: "#F3C1B8" }),
      shape("ellipse", { cx: "28", cy: "44", rx: "1.2", ry: "1.6", fill: "#974c8a", stroke: "none" }),
      shape("ellipse", { cx: "36", cy: "44", rx: "1.2", ry: "1.6", fill: "#974c8a", stroke: "none" }),
      shape("circle", { cx: "25", cy: "32", r: "1.6", fill: "#974c8a", stroke: "none" }),
      shape("circle", { cx: "39", cy: "32", r: "1.6", fill: "#974c8a", stroke: "none" }),
      shape("ellipse", { cx: "24", cy: "24", rx: "5", ry: "3.5", fill: "#8B5E3C", stroke: "none" })
    ]);
  }

  function pig() {
    return svg([
      shape("ellipse", { cx: "32", cy: "36", rx: "18", ry: "16", fill: "#F3C1B8" }),
      shape("path", { d: "M16 28c-6-8-2-12 2-8", fill: "#F3C1B8" }),
      shape("path", { d: "M48 28c6-8 2-12-2-8", fill: "#F3C1B8" }),
      shape("ellipse", { cx: "32", cy: "42", rx: "8", ry: "6", fill: "#F6B7AE" }),
      shape("circle", { cx: "29", cy: "42", r: "1.1", fill: "#974c8a", stroke: "none" }),
      shape("circle", { cx: "35", cy: "42", r: "1.1", fill: "#974c8a", stroke: "none" }),
      shape("circle", { cx: "25", cy: "32", r: "1.4", fill: "#974c8a", stroke: "none" }),
      shape("circle", { cx: "39", cy: "32", r: "1.4", fill: "#974c8a", stroke: "none" })
    ]);
  }

  function fish() {
    return svg([
      shape("ellipse", { cx: "30", cy: "34", rx: "16", ry: "10", fill: "#E8C36A" }),
      shape("path", { d: "M46 34l12-10v20z", fill: "#E8C36A" }),
      shape("circle", { cx: "22", cy: "32", r: "1.5", fill: "#974c8a", stroke: "none" }),
      shape("path", { d: "M28 28c4 4 4 8 0 12", fill: "none" })
    ]);
  }

  function beans() {
    return svg([
      shape("ellipse", { cx: "22", cy: "36", rx: "8", ry: "12", fill: "#8FBF7A" }),
      shape("ellipse", { cx: "34", cy: "32", rx: "8", ry: "12", fill: "#E8C36A" }),
      shape("ellipse", { cx: "44", cy: "40", rx: "8", ry: "11", fill: "#C47B4A" }),
      shape("path", { d: "M22 28c2 6 2 10 0 16M34 24c2 6 2 10 0 16" })
    ]);
  }

  function greens() {
    return svg([
      shape("path", { d: "M34 52C34 30 18 18 10 16c6 14 12 24 24 36z", fill: "#6FA86A" }),
      shape("path", { d: "M30 52C30 28 46 14 56 12c-8 14-14 26-26 40z", fill: "#8FBF7A" }),
      shape("path", { d: "M32 18c2 10 2 20 0 34" }),
      shape("path", { d: "M24 34c4 2 6 2 8 0M36 28c4 2 8 2 12 0" })
    ]);
  }

  function potato() {
    return svg([
      shape("ellipse", { cx: "32", cy: "34", rx: "18", ry: "13", fill: "#C47B4A" }),
      shape("circle", { cx: "24", cy: "32", r: "1.3", fill: "#974c8a", stroke: "none" }),
      shape("circle", { cx: "34", cy: "30", r: "1.3", fill: "#974c8a", stroke: "none" }),
      shape("circle", { cx: "40", cy: "38", r: "1.3", fill: "#974c8a", stroke: "none" })
    ]);
  }

  function rice() {
    return svg([
      shape("path", { d: "M12 28h40c-2 14-10 22-20 22S14 42 12 28z", fill: "#F6F1E4" }),
      shape("ellipse", { cx: "32", cy: "28", rx: "20", ry: "5", fill: "#E8C36A" }),
      shape("circle", { cx: "24", cy: "28", r: "1.2", fill: "#974c8a", stroke: "none" }),
      shape("circle", { cx: "32", cy: "30", r: "1.2", fill: "#974c8a", stroke: "none" }),
      shape("circle", { cx: "40", cy: "27", r: "1.2", fill: "#974c8a", stroke: "none" })
    ]);
  }

  function pasta() {
    return svg([
      shape("ellipse", { cx: "32", cy: "38", rx: "20", ry: "8", fill: "#F6F1E4" }),
      shape("path", { d: "M18 34c4 6 8 6 12 0s8-6 12 0", fill: "none", stroke: "#E8C36A", "stroke-width": "4" }),
      shape("path", { d: "M20 40c4 4 8 4 12 0", fill: "none" })
    ]);
  }

  function egg() {
    return svg([
      shape("path", { d: "M32 12c10 0 16 12 16 24a16 16 0 0 1-32 0c0-12 6-24 16-24z", fill: "#F6F1E4" })
    ]);
  }

  function corn() {
    return svg([
      shape("path", { d: "M24 14c8 4 12 14 10 36H30C28 28 26 18 24 14z", fill: "#6FA86A" }),
      shape("path", { d: "M40 14c-8 4-12 14-10 36h4C36 28 38 18 40 14z", fill: "#8FBF7A" }),
      shape("ellipse", { cx: "32", cy: "36", rx: "8", ry: "16", fill: "#F2D15A" }),
      shape("path", { d: "M28 26h8M27 32h10M27 38h10M28 44h8" })
    ]);
  }

  function carrot() {
    return svg([
      shape("path", { d: "M32 24c8 6 12 16 8 30-6-4-12-4-16 0-2-14 2-24 8-30z", fill: "#E07A3D" }),
      shape("path", { d: "M32 24c-6-8-4-14 0-16 2 6 2 10 0 16z", fill: "#6FA86A" }),
      shape("path", { d: "M32 22c6-6 10-6 14-2-6 2-10 2-14 2z", fill: "#8FBF7A" })
    ]);
  }

  function apple() {
    return svg([
      shape("circle", { cx: "32", cy: "36", r: "16", fill: "#C44536" }),
      shape("path", { d: "M32 20c2-8 8-10 10-8", fill: "none" }),
      shape("path", { d: "M32 22c6-2 10 2 10 6-6-2-8-4-10-6z", fill: "#6FA86A" })
    ]);
  }

  function cupcake() {
    return svg([
      shape("path", { d: "M18 36h28l-4 16H22z", fill: "#E8C36A" }),
      shape("path", { d: "M20 36c2 5 6 5 8 0s6-5 8 0 6 5 8 0" }),
      shape("path", { d: "M18 30c2-12 26-12 28 0 0 6-6 10-14 10s-14-4-14-10z", fill: "#F3C1B8" }),
      shape("circle", { cx: "32", cy: "16", r: "4", fill: "#C44536" })
    ]);
  }

  function bread() {
    return svg([
      shape("path", { d: "M14 36c0-10 8-16 18-16s18 6 18 16v10H14V36z", fill: "#E8C36A" }),
      shape("path", { d: "M24 28c2 6 4 8 8 8s6-2 8-8" })
    ]);
  }

  function pot() {
    return svg([
      shape("path", { d: "M16 28h32v4a16 16 0 0 1-32 0v-4z", fill: "#F6F1E4" }),
      shape("path", { d: "M12 28h40" }),
      shape("path", { d: "M24 28c0-8 16-8 16 0", fill: "#E8C36A" }),
      shape("path", { d: "M32 12v8" }),
      shape("path", { d: "M10 34h6M48 34h6" })
    ]);
  }

  var CATEGORY_BY_ICON = {
    cow: "beef",
    chicken: "poultry",
    turkey: "poultry",
    pig: "pork",
    fish: "fish",
    beans: "vegetable",
    greens: "vegetable",
    potato: "vegetable",
    corn: "vegetable",
    carrot: "vegetable",
    cupcake: "dessert"
  };

  var DRAW = {
    chicken: chicken,
    turkey: turkey,
    cow: cow,
    pig: pig,
    fish: fish,
    beans: beans,
    greens: greens,
    potato: potato,
    rice: rice,
    pasta: pasta,
    egg: egg,
    corn: corn,
    carrot: carrot,
    apple: apple,
    bread: bread,
    cupcake: cupcake,
    pot: pot
  };

  function knownName(value) {
    var name = String(value || "").trim().toLowerCase();
    if (DRAW[name]) return name;
    if (ALIASES[name]) return ALIASES[name];
    return "";
  }

  function wordAt(text, word) {
    var escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    var plural = /s$/i.test(word) ? "" : "s?";
    var match = new RegExp("\\b" + escaped + plural + "\\b", "i").exec(text);
    return match ? match.index : -1;
  }

  function matchText(text) {
    var value = String(text || "");
    if (!value.trim()) return "";
    if (/\bpot pies?\b/i.test(value)) return "chicken";
    if (/\bshepherd'?s?\s+pies?\b/i.test(value)) return "cow";
    for (var d = 0; d < DESSERT_WORDS.length; d++) {
      if (wordAt(value, DESSERT_WORDS[d]) >= 0) return "cupcake";
    }
    var bestAt = -1;
    var bestName = "";
    for (var i = 0; i < KEYWORDS.length; i++) {
      var words = KEYWORDS[i].words;
      for (var w = 0; w < words.length; w++) {
        var at = wordAt(value, words[w]);
        if (at >= 0 && (bestAt < 0 || at < bestAt)) {
          bestAt = at;
          bestName = KEYWORDS[i].name;
        }
      }
    }
    return bestName;
  }

  function categoryForIcon(name) {
    var icon = knownName(name) || "pot";
    return CATEGORY_BY_ICON[icon] || "other";
  }

  function pickIcon(recipe) {
    var item = recipe || {};
    var chosen = knownName(item.icon || item.Icon);
    if (chosen) return chosen;
    var fromTitle = matchText(item.title);
    if (fromTitle) return fromTitle;
    var ingredients = Array.isArray(item.ingredients) ? item.ingredients.join(" ") : "";
    var fromIngredients = matchText(ingredients);
    if (fromIngredients) return fromIngredients;
    var fromSummary = matchText(item.summary);
    if (fromSummary) return fromSummary;
    return "pot";
  }

  function drawIcon(name) {
    var draw = DRAW[knownName(name) || "pot"] || pot;
    return draw();
  }

  function categoryFor(recipe) {
    return categoryForIcon(pickIcon(recipe));
  }

  function gridIcon() {
    return svg([
      shape("rect", { x: "14", y: "14", width: "14", height: "14", rx: "2", fill: "#E8C36A" }),
      shape("rect", { x: "36", y: "14", width: "14", height: "14", rx: "2", fill: "#8FBF7A" }),
      shape("rect", { x: "14", y: "36", width: "14", height: "14", rx: "2", fill: "#E07A3D" }),
      shape("rect", { x: "36", y: "36", width: "14", height: "14", rx: "2", fill: "#C44536" })
    ]);
  }

  window.PantryRecipeIcons = {
    names: Object.keys(DRAW),
    pick: pickIcon,
    draw: drawIcon,
    category: categoryFor,
    categoryForIcon: categoryForIcon,
    grid: gridIcon
  };
})();
