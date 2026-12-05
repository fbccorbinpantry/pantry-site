/**
 * Local checks for the pantry site.
 * Sign-up requests are mocked. This file never contacts the live Apps Script.
 *
 * One-time setup from the repo root, then run the file:
 *   npm install playwright @axe-core/playwright
 *   npx playwright install chromium
 *   node tests/check.mjs
 *
 * Do not commit node_modules. The website itself has no build step.
 */
import { spawn } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const artifacts = "/opt/cursor/artifacts";
const failures = [];
const SIGNUP_HOST = "script.google.com";

function check(condition, message) {
  if (condition) {
    console.log("ok:", message);
    return;
  }
  console.error("FAIL:", message);
  failures.push(message);
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close(() => resolve(port));
    });
    server.on("error", reject);
  });
}

function startServer(port) {
  const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], {
    cwd: root,
    stdio: "ignore"
  });
  return server;
}

async function waitForServer(port) {
  for (let i = 0; i < 50; i++) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/`);
      if (response.ok) return;
    } catch (error) {
      /* server still starting */
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("Local server did not start");
}

async function arm(page, mode) {
  const posts = [];
  const blocked = [];
  await page.route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.hostname === SIGNUP_HOST) {
      posts.push({
        url: request.url(),
        method: request.method(),
        headers: request.headers(),
        body: request.postData() || ""
      });
      if (mode === "success" || mode === "success-slow") {
        if (mode === "success-slow" && page._releaseSignup) {
          await page._releaseSignup;
        }
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ ok: true })
        });
      }
      if (mode === "error") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ ok: false, error: "missing last_name" })
        });
      }
      blocked.push(request.url());
      return route.abort("failed");
    }
    if (url.hostname !== "127.0.0.1" && url.hostname !== "localhost") {
      blocked.push(request.url());
      return route.abort("failed");
    }
    return route.continue();
  });
  return { posts, blocked };
}

async function prepare(page) {
  await page.waitForFunction(() => {
    const link = document.querySelector("footer [data-pantry='phone']");
    return link && link.textContent.trim().length > 0 && (link.getAttribute("href") || "").startsWith("tel:");
  });
}

async function axe(page, label) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const serious = results.violations.filter((item) => item.impact === "serious" || item.impact === "critical" || item.impact === "moderate");
  if (!serious.length) {
    check(true, `axe ${label}`);
    return;
  }
  const detail = serious
    .map((item) => `${item.id} (${item.impact}): ${item.help} [${item.nodes.length}]`)
    .join("; ");
  check(false, `axe ${label}: ${detail}`);
}

async function noOverflow(page, label) {
  const ok = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
  check(ok, `${label} has no horizontal scroll`);
}

async function fontAndTargets(page, label) {
  const report = await page.evaluate(() => {
    const bodySize = parseFloat(getComputedStyle(document.body).fontSize);
    const input = document.querySelector("input, select");
    const inputSize = input ? parseFloat(getComputedStyle(input).fontSize) : bodySize;
    const selectors = ["nav a", ".button", ".stack-link", "summary", "input", "select"];
    const small = [];
    selectors.forEach((selector) => {
      document.querySelectorAll(selector).forEach((el) => {
        if (el.closest("[aria-hidden='true']") || el.getAttribute("aria-hidden") === "true") return;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) return;
        if (rect.height < 44 || rect.width < 44) {
          small.push(`${selector} ${Math.round(rect.width)}x${Math.round(rect.height)} ${el.textContent.trim().slice(0, 40)}`);
        }
      });
    });
    return { bodySize, inputSize, small };
  });
  check(report.bodySize >= 16, `${label} base font ${report.bodySize}px`);
  check(report.inputSize >= 16, `${label} input font ${report.inputSize}px`);
  check(report.small.length === 0, `${label} tap targets ${report.small.join(" | ") || "ok"}`);
}

async function fillExample(page, options = {}) {
  await page.locator("#first_name").fill("ExampleTest");
  await page.locator("#last_name").fill("DeleteMe");
  await page.locator("#dob").fill(options.dob === undefined ? "01/02/1900" : options.dob);
  if (options.language) await page.locator("#language").selectOption(options.language);
  await page.locator("#street").fill("123 Example Lane");
  await page.locator("#apt").fill("DeleteMe");
  await page.locator("#city").fill("Exampletown");
  await page.locator("#state").fill("KY");
  await page.locator("#zip").fill("99999");
}

const port = await freePort();
const server = startServer(port);
const base = `http://127.0.0.1:${port}`;
let browser;

try {
  await waitForServer(port);
  await mkdir(artifacts, { recursive: true });

  const homeHtml = await readFile(path.join(root, "index.html"), "utf8");
  const visibleHome = homeHtml.replace(/<!--[\s\S]*?-->/g, "");
  check(homeHtml.includes("TODO: Donate button"), "donate TODO is in the home page");
  check(homeHtml.includes("TODO: Add one or two photos"), "photo TODO is in the home page");
  check(!/donate/i.test(visibleHome), "donate control is not shown to visitors");
  check(!/fonts\.google|googletagmanager|google-analytics|cdn\./i.test(homeHtml), "home page has no third-party hosts");
  check(!/<iframe/i.test(homeHtml + await readFile(path.join(root, "signup/index.html"), "utf8") + await readFile(path.join(root, "recipes/index.html"), "utf8")), "no embedded map");

  const recipesFile = JSON.parse(await readFile(path.join(root, "data/recipes.json"), "utf8"));
  check(Array.isArray(recipesFile) && recipesFile.length === 0, "recipes.json ships empty");

  const signupJs = await readFile(path.join(root, "js/signup.js"), "utf8");
  const signupUrl = "https://script.google.com/macros/s/AKfycbyXdVrgvfl1haU17w8I2jUh9Uw6aOzsRZAscHDC7a0oiChp2hvr7-SaiE5QuDtG2Ix1eg/exec";
  check(signupJs.includes(signupUrl), "SIGNUP_URL is the Apps Script address");
  check(signupJs.indexOf(signupUrl) === signupJs.lastIndexOf(signupUrl), "SIGNUP_URL appears once");
  check(!/headers\s*:/.test(signupJs), "fetch sets no custom headers");

  const recipesJs = await readFile(path.join(root, "js/recipes.js"), "utf8");
  check(recipesJs.includes("function loadRecipeData"), "recipe loader is separate");
  check(recipesJs.includes("function renderRecipeCards"), "recipe cards are separate");

  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
    locale: "en-US"
  });

  async function open(pathname, mode) {
    const page = await context.newPage();
    const traffic = await arm(page, mode);
    await page.goto(base + pathname, { waitUntil: "load" });
    await prepare(page);
    return { page, traffic };
  }

  const home = await open("/", "block");
  const homeFacts = await home.page.evaluate(() => ({
    hours: document.querySelector("[data-pantry='hours']").textContent,
    address: document.querySelector("[data-pantry='address']").textContent,
    phone: document.querySelector("[data-pantry='phone']").textContent,
    email: document.querySelector("[data-pantry='email']").textContent,
    counties: document.querySelector("[data-pantry='counties']").textContent,
    maps: document.querySelector("[data-pantry='maps']").getAttribute("href"),
    pantry: window.PANTRY
  }));
  check(homeFacts.hours === "Thursdays, 12 to 2 PM", "hours come from the data file");
  check(homeFacts.address === "401 N. Laurel Ave, Corbin, KY 40701", "address comes from the data file");
  check(homeFacts.phone === "606-528-4738", "phone comes from the data file");
  check(homeFacts.email === "fbccorbinpantry@gmail.com", "email comes from the data file");
  check(homeFacts.counties === "Knox, Whitley, and Laurel counties", "counties come from the data file");
  check(
    homeFacts.maps === "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(homeFacts.address),
    "maps link is a plain Google Maps search"
  );
  check((await home.page.locator("iframe").count()) === 0, "home has no iframe");
  const homeText = await home.page.locator("body").innerText();
  check(homeText.includes("since 1990"), "about text includes 1990");
  check(homeText.includes("1,100"), "about text includes 1,100 families");
  check(homeText.includes("2,000"), "about text includes 2,000 people");
  check(homeText.includes("Blessing Box"), "about text includes the Blessing Box");
  check(homeText.includes("food pantry card"), "what to bring is on the page");
  check(homeText.includes("volunteer at the window"), "first visit help is on the page");
  check((await home.page.locator("a.button[href='/signup']").count()) >= 1, "sign-up button points at /signup");
  await noOverflow(home.page, "home 375");
  await fontAndTargets(home.page, "home");
  await axe(home.page, "home");
  await home.page.screenshot({ path: path.join(artifacts, "home_375.png"), fullPage: true });
  check(home.traffic.posts.length === 0 && home.traffic.blocked.length === 0, "home did not call Google");
  await home.page.close();

  const signup = await open("/signup", "block");
  check((await signup.page.locator("#city").inputValue()) === "Corbin", "city defaults to Corbin");
  check((await signup.page.locator("#state").inputValue()) === "KY", "state defaults to KY");
  check((await signup.page.locator("#dob").getAttribute("type")) === "text", "date of birth is plain text");
  check((await signup.page.locator("#dob").getAttribute("placeholder")) === "MM/DD/YYYY", "date placeholder");
  const fieldNames = await signup.page.$$eval("#signup-form input, #signup-form select, #signup-form textarea", (els) =>
    els.map((el) => el.getAttribute("name"))
  );
  check(
    JSON.stringify([...fieldNames].sort()) === JSON.stringify(["apt", "city", "dob", "first_name", "language", "last_name", "state", "street", "website", "zip"]),
    "form has only the requested fields plus the honeypot"
  );
  const languages = await signup.page.$$eval("#language option", (els) => els.map((el) => el.value).filter(Boolean));
  check(
    JSON.stringify(languages) === JSON.stringify(["English", "Spanish", "Chinese", "Japanese", "French", "Vietnamese", "German", "Arabic", "Swahili", "Ukrainian", "Cantonese", "Other"]),
    "language choices match"
  );
  const honeypot = await signup.page.evaluate(() => {
    const input = document.getElementById("website");
    const box = input.getBoundingClientRect();
    return {
      tab: input.getAttribute("tabindex"),
      auto: input.getAttribute("autocomplete"),
      hidden: input.getAttribute("aria-hidden"),
      parentHidden: input.parentElement.getAttribute("aria-hidden"),
      off: box.x < 0 || box.width < 2 || box.height < 2
    };
  });
  check(honeypot.tab === "-1" && honeypot.auto === "off" && honeypot.hidden === "true" && honeypot.parentHidden === "true" && honeypot.off, "honeypot is off screen and hidden from assistive tech");
  const privacy = await signup.page.locator("#privacy-note").innerText();
  check(/never sell/i.test(privacy) && /volunteers/i.test(privacy), "privacy note is above the button");
  await noOverflow(signup.page, "signup 375");
  await fontAndTargets(signup.page, "signup");
  await axe(signup.page, "signup");
  await signup.page.screenshot({ path: path.join(artifacts, "signup_375.png"), fullPage: true });

  await signup.page.locator("#first_name").fill("");
  await signup.page.locator("#last_name").fill("");
  await signup.page.locator("#dob").fill("13/40/1990");
  await signup.page.locator("#street").fill("");
  await signup.page.locator("#city").fill("");
  await signup.page.locator("#state").fill("");
  await signup.page.locator("#zip").fill("12");
  await signup.page.locator("#submit-button").click();
  await signup.page.locator("#first_name-error").waitFor();
  check((await signup.page.locator("#first_name").getAttribute("aria-invalid")) === "true", "invalid first name is marked");
  check((await signup.page.locator("#first_name").getAttribute("aria-describedby")) === "first_name-error", "first name error is tied to the field");
  check((await signup.page.locator("#first_name-error").innerText()).includes("Please enter your first name."), "first name message");
  check((await signup.page.locator("#dob-error").innerText()).includes("MM/DD/YYYY"), "date message");
  check((await signup.page.locator("#zip-error").innerText()).includes("5-digit"), "ZIP message");
  check(signup.traffic.posts.length === 0, "invalid form does not submit");
  await axe(signup.page, "signup validation");
  await signup.page.screenshot({ path: path.join(artifacts, "signup_validation_375.png"), fullPage: true });
  await signup.page.close();

  const recipes = await open("/recipes", "block");
  check((await recipes.page.locator("#recipes-status").innerText()).includes("Recipes coming soon"), "empty recipes show a kind message");
  check((await recipes.page.locator(".recipe").count()) === 0, "no recipe cards are invented");
  const loaded = await recipes.page.evaluate(() => window.PantryRecipes.loadRecipeData("/data/recipes.json"));
  check(Array.isArray(loaded) && loaded.length === 0, "loader returns the empty list");
  await recipes.page.evaluate(() => {
    window.PantryRecipes.renderRecipeCards(
      [
        {
          title: "ExampleTest soup DeleteMe",
          ingredients: ["Example ingredient DeleteMe"],
          steps: ["Example step DeleteMe"],
          image: "javascript:alert(1)"
        }
      ],
      document.getElementById("recipe-list"),
      document.getElementById("recipes-status")
    );
  });
  check((await recipes.page.getByRole("heading", { name: "ExampleTest soup DeleteMe" }).count()) === 1, "card renderer draws a title from data");
  check((await recipes.page.locator(".recipe img").count()) === 0, "unsafe image paths are dropped");
  check((await recipes.page.locator("body").innerText()).includes("Example ingredient DeleteMe"), "card renderer draws ingredients");
  await noOverflow(recipes.page, "recipes 375");
  await recipes.page.evaluate(() => {
    document.getElementById("recipe-list").textContent = "";
    const status = document.getElementById("recipes-status");
    status.hidden = false;
    status.textContent = "Recipes coming soon. Please check back later.";
  });
  await axe(recipes.page, "recipes");
  await recipes.page.screenshot({ path: path.join(artifacts, "recipes_375.png"), fullPage: true });
  check(recipes.traffic.blocked.length === 0, "recipes page stays on this site");
  await recipes.page.close();

  const success = await open("/signup", "success-slow");
  let release;
  success.page._releaseSignup = new Promise((resolve) => {
    release = resolve;
  });
  await fillExample(success.page, { language: "English" });
  const clickPromise = success.page.locator("#submit-button").click();
  await success.page.waitForFunction(() => {
    const button = document.getElementById("submit-button");
    return button && button.disabled && button.textContent.includes("Sending");
  });
  check(true, "button is disabled while sending");
  release();
  await clickPromise;
  await success.page.getByRole("heading", { name: "You are signed up" }).waitFor();
  const successText = await success.page.locator("body").innerText();
  check(successText.includes("A volunteer will check your info with you at your next visit."), "confirmation explains the next visit");
  check(successText.includes("Thursdays, 12 to 2 PM"), "confirmation includes hours");
  check(successText.includes("401 N. Laurel Ave, Corbin, KY 40701"), "confirmation includes the address");
  check((await success.page.locator("#signup-form").count()) === 0, "the form is replaced after success");
  check(success.traffic.posts.length === 1, "one mocked sign-up request");
  const post = success.traffic.posts[0];
  check(post.method === "POST", "sign-up uses POST");
  check(post.url === signupUrl, "sign-up posts to the config URL");
  check(String(post.headers["content-type"] || "").includes("application/x-www-form-urlencoded"), "body is URL encoded");
  check(!String(post.headers["content-type"] || "").includes("application/json"), "body is not JSON");
  const params = new URLSearchParams(post.body);
  check(params.get("first_name") === "ExampleTest", "example first name was sent");
  check(params.get("last_name") === "DeleteMe", "example last name was sent");
  check(params.get("dob") === "01/02/1900", "example date was sent");
  check(params.get("language") === "English", "language was sent");
  check(params.get("street") === "123 Example Lane", "example street was sent");
  check(params.get("apt") === "DeleteMe", "example apartment was sent");
  check(params.get("city") === "Exampletown", "example city was sent");
  check(params.get("state") === "KY", "state was sent");
  check(params.get("zip") === "99999", "example ZIP was sent");
  check(params.get("website") === "", "empty honeypot was sent");
  check(
    JSON.stringify([...params.keys()].sort()) === JSON.stringify(["apt", "city", "dob", "first_name", "language", "last_name", "state", "street", "website", "zip"]),
    "request has no extra fields"
  );
  check(success.traffic.blocked.length === 0, "success path did not leave the mock");
  await axe(success.page, "signup confirmation");
  await success.page.screenshot({ path: path.join(artifacts, "signup_confirmation_375.png"), fullPage: true });
  await success.page.close();

  const errorPage = await open("/signup", "error");
  await fillExample(errorPage.page, { dob: "", language: "" });
  await errorPage.page.locator("#submit-button").click();
  await errorPage.page.locator("#form-alert").waitFor();
  const errorText = await errorPage.page.locator("body").innerText();
  check(errorText.includes("We could not save your sign-up."), "server error is friendly");
  check(!errorText.includes("missing last_name"), "raw server error is not shown");
  check(errorText.includes("606-528-4738"), "server error shows the phone number");
  check((await errorPage.page.locator("#first_name").inputValue()) === "ExampleTest", "form keeps the example first name");
  check((await errorPage.page.locator("#last_name").inputValue()) === "DeleteMe", "form keeps the example last name");
  check((await errorPage.page.locator("#street").inputValue()) === "123 Example Lane", "form keeps the example street");
  check(await errorPage.page.locator("#submit-button").isEnabled(), "button works again after an error");
  await axe(errorPage.page, "signup server error");
  await errorPage.page.screenshot({ path: path.join(artifacts, "signup_server_error_375.png"), fullPage: true });
  await errorPage.page.close();

  const network = await open("/signup", "network");
  await fillExample(network.page, { dob: "", language: "" });
  await network.page.locator("#submit-button").click();
  await network.page.locator("#form-alert").waitFor();
  const networkText = await network.page.locator("body").innerText();
  check(networkText.includes("call us and we will help you"), "network error is friendly");
  check(networkText.includes("606-528-4738"), "network error shows the phone number");
  check((await network.page.locator("#signup-form").count()) === 1, "form stays on a network error");
  check(network.traffic.posts.length === 1, "network failure was still only a blocked mock");
  await network.page.close();

  const wide = await context.newPage();
  await wide.setViewportSize({ width: 1280, height: 800 });
  await arm(wide, "block");
  await wide.goto(base + "/", { waitUntil: "load" });
  await prepare(wide);
  await noOverflow(wide, "home 1280");
  await wide.close();

  const narrow = await context.newPage();
  await narrow.setViewportSize({ width: 320, height: 700 });
  await arm(narrow, "block");
  await narrow.goto(base + "/signup", { waitUntil: "load" });
  await prepare(narrow);
  await noOverflow(narrow, "signup 320");
  await narrow.close();
} finally {
  if (browser) await browser.close();
  if (!server.killed) server.kill("SIGTERM");
}

if (failures.length) {
  console.error(`\n${failures.length} check(s) failed.`);
  process.exit(1);
}
console.log("\nAll checks passed.");
