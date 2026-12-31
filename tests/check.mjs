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

const EXAMPLE_CARD = {
  id: "EXAMPLE_FILE_ID_1",
  slug: "example-bean-soup",
  title: "Example Bean Soup",
  summary: "Example subtitle line",
  source: { name: "Example Recipe Site", url: "https://www.example.com/example-bean-soup" },
  hasImage: false
};

const EXAMPLE_RECIPE = {
  id: "EXAMPLE_FILE_ID_1",
  slug: "example-bean-soup",
  title: "Example Bean Soup",
  hasImage: false,
  summary: "Example subtitle line",
  servings: "4",
  time: { prep: "10 min", cook: "30 min", total: "40 min", soak: "1 hour" },
  method: "Stovetop",
  ingredients: ["1 can example beans", "For the topping:", "1 example green onion"],
  steps: ["Example step one.", "Example step two."],
  notes: ["Example pantry note."],
  source: { name: "Example Recipe Site", url: "https://www.example.com/example-bean-soup" }
};

const EXAMPLE_GIF = "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

const LIVE_SCHEDULE = {
  tz: "America/New_York",
  generated: "2026-12-04T23:57:19-05:00",
  calendar: true,
  days: [
    { date: "2026-12-10", open: true },
    { date: "2026-12-17", open: true },
    { date: "2026-12-24", open: true },
    { date: "2026-12-31", open: false, reason: "5th Thursday" },
    { date: "2027-01-07", open: true }
  ]
};

function easternToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function scheduleMock(mode) {
  if (mode === "meats-holiday") {
    return { tz: "America/New_York", calendar: true, days: [{ date: easternToday(), open: false, reason: "Christmas Eve" }] };
  }
  if (mode === "schedule-open-fifth") {
    return {
      tz: "America/New_York",
      generated: "2026-12-18T10:00:00-05:00",
      calendar: true,
      days: [
        { date: "2026-12-10", open: true },
        { date: "2026-12-17", open: true },
        { date: "2026-12-24", open: false, reason: "Christmas Eve" },
        { date: "2026-12-31", open: true },
        { date: "2027-01-07", open: true }
      ]
    };
  }
  if (mode === "schedule-after-eve") {
    return {
      tz: "America/New_York",
      generated: "2026-12-31T10:23:48-05:00",
      calendar: true,
      days: [
        { date: "2026-12-31", open: true },
        { date: "2027-01-07", open: true },
        { date: "2027-01-14", open: true }
      ]
    };
  }
  if (mode === "schedule-next") return LIVE_SCHEDULE;
  if (mode === "schedule-nocal") {
    return {
      tz: LIVE_SCHEDULE.tz,
      generated: LIVE_SCHEDULE.generated,
      calendar: false,
      days: LIVE_SCHEDULE.days
    };
  }
  return { ok: true, service: "pantry-signup" };
}

function recipeMock(url, mode) {
  const recipe = url.searchParams.get("recipe");
  const img = url.searchParams.get("img");
  if (mode === "recipes-error") return { error: "unavailable" };
  if (mode === "recipes-empty") return url.searchParams.get("recipes") === "list" ? [] : { error: "not found" };
  if (mode === "recipes-missing") return { error: "not found" };
  if (mode === "recipes-image") {
    if (img) return { mime: "image/gif", data: EXAMPLE_GIF };
    if (recipe) return { ...EXAMPLE_RECIPE, hasImage: true };
    return [{ ...EXAMPLE_CARD, hasImage: true }];
  }
  if (mode === "recipes-filter" && url.searchParams.get("recipes") === "list") {
    return [
      { id: "EX1", slug: "example-oxtail-soup", title: "Example Oxtail Soup", hasImage: false },
      { id: "EX2", slug: "example-chicken-soup", title: "Example Chicken Soup", hasImage: false },
      { id: "EX3", slug: "example-white-beans", title: "Example White Beans", hasImage: false },
      { id: "EX4", slug: "example-mystery-dish", title: "Example Mystery Dish", hasImage: false },
      { id: "EX5", slug: "example-chocolate-frosting", title: "Example Chocolate Frosting", hasImage: false },
      { id: "EX6", slug: "example-chicken-pot-pie", title: "Example Chicken Pot Pie", hasImage: false }
    ];
  }
  if (img) return { error: "no image" };
  if (recipe) return recipe === "example-bean-soup" ? EXAMPLE_RECIPE : { error: "not found" };
  return [EXAMPLE_CARD];
}

async function arm(page, mode) {
  const posts = [];
  const blocked = [];
  let linkGone = false;
  await page.route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.hostname === SIGNUP_HOST) {
      if (url.searchParams.get("schedule") === "next") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(scheduleMock(mode))
        });
      }
      if (typeof mode === "string" && mode.indexOf("recipes-") === 0) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(recipeMock(url, mode))
        });
      }
      if (url.searchParams.get("action") === "verify_address") {
        const suggestion = {
          street: "1 EXAMPLE STREET",
          apt: "",
          city: "CORBIN",
          state: "KY",
          zip5: "40701",
          zip4: "1234"
        };
        if (mode === "address-match") {
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ ok: true, usps: "ok", match: true, suggestion: suggestion, dpv: "Y", county: "Whitley", in_area: false })
          });
        }
        if (mode === "address-same") {
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              ok: true,
              usps: "ok",
              match: true,
              suggestion: { street: "1 EXAMPLE ST", apt: "", city: "CORBIN", state: "KY", zip5: "40701", zip4: "1234" },
              dpv: "Y",
              county: "Whitley",
              in_area: true
            })
          });
        }
        if (mode === "address-unit") {
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              ok: true,
              usps: "ok",
              match: true,
              suggestion: { street: "401 N LAUREL AVE", apt: "", city: "CORBIN", state: "KY", zip5: "40701", zip4: "1234" },
              dpv: "D",
              county: "Whitley",
              in_area: true
            })
          });
        }
        if (mode === "address-miss") {
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ ok: true, usps: "ok", match: false, suggestion: null, dpv: "", county: "Whitley", in_area: false })
          });
        }
        if (mode === "address-skipped" || mode === "address-usps-error") {
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              ok: true,
              usps: mode === "address-skipped" ? "skipped" : "error",
              match: false,
              suggestion: null,
              county: "Whitley",
              in_area: false
            })
          });
        }
        if (mode === "address-junk") {
          return route.fulfill({ status: 200, contentType: "text/plain", body: "not json" });
        }
        if (mode === "address-slow") {
          await new Promise((resolve) => setTimeout(resolve, 6000));
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ ok: true, match: false, county: "Whitley", in_area: false })
          });
        }
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ ok: false })
        });
      }
      if (url.searchParams.get("action") === "links_public" && mode === "links-public") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            ok: true,
            sections: [
              { id: "health", title: "Health", entries: [{ name: "Example Clinic", text: "Example help text.", counties: ["whitley"], links: [], phones: [], lines: [], texts: [] }] },
              { id: "legal", title: "Legal help", entries: [] }
            ]
          })
        });
      }
      if (url.searchParams.get("action") === "meats_public") {
        const open = mode === "meats-open" || mode === "meats-holiday";
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(open ? {
            ok: true,
            windowOpen: true,
            items: [
              { name: "Example Oxtail", out: false },
              { name: "Example Shrimp", out: true }
            ],
            message: "While supplies last."
          } : {
            ok: true,
            windowOpen: false,
            items: [],
            message: "The list goes up at 11:50 on open days."
          })
        });
      }
      posts.push({
        url: request.url(),
        method: request.method(),
        headers: request.headers(),
        body: request.postData() || ""
      });
      if (mode === "links" || mode === "volunteer" || mode === "recipe" || mode === "review" || mode === "contacts") {
        if (mode === "links") {
          const params = new URLSearchParams(request.postData() || "");
          const code = (params.get("volunteer_code") || "").replace(/\s+/g, " ").trim().toLowerCase();
          if (code !== "apple river chair") {
            return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: false, error: "That code is not right." }) });
          }
          const action = params.get("action");
          const example = { id: "help-900", topic: "health", name: "Example Clinic", text: "Example help text.", counties: ["whitley"], links: [], phones: ["(606) 555-0100"], lines: [], texts: [] };
          let payload = { ok: false, error: "Unknown request." };
          if (action === "check") payload = { ok: true };
          if (action === "links_state") payload = { ok: true, links: linkGone ? [] : [example], removed: linkGone ? [example] : [] };
          if (action === "links_draft") {
            var pasted = String(params.get("url") || "");
            payload = pasted.indexOf("pantry") !== -1
              ? { ok: false, blocked: true, error: "This looks like another food pantry. We do not list those." }
              : pasted === "https://example.com"
                ? { ok: false, error: "The helper could not read that page. You can type the listing yourself." }
                : { ok: true, draft: { name: "Example Clinic", text: "Example help text.", phones: "(606) 555-0100", website: "https://example.com/clinic", topic: "health", counties: "whitley" }, note: "Filled in by AI. Please check it." };
          }
          if (action === "links_save") payload = { ok: true };
          if (action === "links_remove") {
            linkGone = true;
            payload = { ok: true };
          }
          if (action === "links_undo") {
            linkGone = false;
            payload = { ok: true };
          }
          return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(payload) });
        }
        if (mode === "recipe") {
          const params = new URLSearchParams(request.postData() || "");
          const code = (params.get("volunteer_code") || "").replace(/\s+/g, " ").trim().toLowerCase();
          if (code !== "apple river chair") {
            return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: false, error: "That code is not right." }) });
          }
          const action = params.get("action");
          let payload = { ok: true };
          if (action === "recipes_draft") {
            payload = { ok: true, title: "Example Bean Soup", markdown: "# Example Bean Soup\n\n## Ingredients\n- 1 can example beans\n\n## Steps\n1. Heat the pot.\n\nOriginal recipe: https://example.com/recipe" };
          }
          if (action === "recipes_save") payload = { ok: true, url: "https://drive.google.com/file/d/example-test" };
          return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(payload) });
        }
        if (mode === "review") {
          const params = new URLSearchParams(request.postData() || "");
          const code = (params.get("volunteer_code") || "").replace(/\s+/g, " ").trim().toLowerCase();
          if (code !== "apple river chair") {
            return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: false, error: "That code is not right." }) });
          }
          const action = params.get("action");
          const sample = { id: "soup", title: "Example Bean Soup", markdown: "# Example Bean Soup\n\n## Ingredients\n- 1 can example beans\n\n## Steps\n1. Heat the pot.\n\nOriginal recipe: https://example.com/recipe" };
          let payload = { ok: true };
          if (action === "recipes_pending") payload = { ok: true, recipes: [{ id: "soup", title: "Example Bean Soup" }] };
          if (action === "recipes_read") payload = { ok: true, id: sample.id, title: sample.title, markdown: sample.markdown + "\n<script>alert(1)</script>" };
          if (action === "recipes_reject" || action === "recipes_approve" || action === "recipes_undo" || action === "recipes_edit") payload = { ok: true, title: "Example Bean Soup" };
          return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(payload) });
        }
        if (mode === "contacts") {
          const params = new URLSearchParams(request.postData() || "");
          const code = (params.get("volunteer_code") || "").replace(/\s+/g, " ").trim().toLowerCase();
          if (code !== "apple river chair") {
            return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: false, error: "That code is not right." }) });
          }
          const action = params.get("action");
          const sample = { id: "contact-1", group: "Store", location: "Example Creek", name: "Example Test Store", phone: "6065550100", role: "Example Dollar", pickup: "Tuesday", notes: "Example note" };
          let payload = { ok: true };
          if (action === "contacts_list") payload = { ok: true, contacts: linkGone ? [] : [sample], removed: linkGone ? [sample] : [] };
          if (action === "contacts_save") payload = { ok: true, id: "contact-1", warning: String(params.get("phone") || "").replace(/\D/g, "").length === 10 ? "" : "Please check the phone number" };
          if (action === "contacts_remove") { linkGone = true; payload = { ok: true }; }
          if (action === "contacts_undo") { linkGone = false; payload = { ok: true }; }
          return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(payload) });
        }
        const params = new URLSearchParams(request.postData() || "");
        if ((params.get("website") || "").trim()) {
          return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
        }
        const code = (params.get("volunteer_code") || "").replace(/\s+/g, " ").trim().toLowerCase();
        if (code !== "apple river chair") {
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ ok: false, error: "That code is not right." })
          });
        }
        const action = params.get("action");
        let payload = { ok: false, error: "Unknown request." };
        if (action === "check") payload = { ok: true };
        if (action === "week_count") payload = { ok: true, count: 2 };
        if (action === "leaders") payload = { ok: true, signupSheetUrl: "https://docs.google.com/spreadsheets/d/example-test" };
        if (action === "meats_state") {
          payload = {
            ok: true,
            saved: ["Oxtail", "Shrimp"],
            today: [{ name: "Oxtail", out: false }],
            docUrl: "https://docs.google.com/document/d/example-test"
          };
        }
        if (action === "meats_suggest") {
          payload = { ok: true, suggestions: ["Oxtail"], match: "Oxtail", needsConfirm: params.get("meat") !== "Oxtail" };
        }
        if (action === "meats_add") payload = { ok: true, name: params.get("confirm") || "Oxtail" };
        if (action === "meats_done") payload = { ok: true, docUrl: "https://docs.google.com/document/d/example-test", count: 1 };
        if (action === "meats_out") payload = { ok: true, today: [{ name: "Oxtail", out: true }] };
        if (action === "meats_print") {
          payload = {
            ok: true,
            season: "winter",
            dateLabel: "Thursday, December 10, 2026",
            items: [
              { name: "Example Oxtail", out: false },
              { name: "Example Chicken", out: false },
              { name: "Example Ground Beef", out: true },
              { name: "Example Fish", out: false }
            ],
            docUrl: "https://docs.google.com/document/d/example-test"
          };
        }
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(payload) });
      }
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
      if (mode === "error-field") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ ok: false, error: "bad zip", field: "zip" })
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

async function legendLayout(page) {
  return page.locator("#cal-legend li").evaluateAll((nodes) => nodes.map((node) => {
    const rect = node.getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom, left: rect.left };
  }));
}

async function printOfficeGap(page) {
  return page.evaluate(() => {
    const tiles = [...document.querySelectorAll(".vol-tiles > a.vol-tile")];
    const above = tiles[tiles.length - 2].getBoundingClientRect();
    const last = tiles[tiles.length - 1].getBoundingClientRect();
    const tileGap = Math.round(last.top - above.bottom);
    function firstVisible(root) {
      return [...root.children].find((el) => getComputedStyle(el).display !== "none");
    }
    const home = document.querySelector(".vol-tiles + .print-office");
    const homeGap = Math.round(firstVisible(home).getBoundingClientRect().top - last.bottom);
    const help = home.querySelector(".print-office-help");
    const action = home.querySelector(".print-office-action");
    const helpGap = getComputedStyle(help).display === "none"
      ? null
      : Math.round(help.getBoundingClientRect().top - action.getBoundingClientRect().bottom);
    const meats = document.getElementById("print-link");
    const done = document.getElementById("meats-done").getBoundingClientRect();
    const meatsGap = Math.round(firstVisible(meats).getBoundingClientRect().top - done.bottom);
    return { tileGap, homeGap, helpGap, meatsGap };
  });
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
  await page.locator("#first_name").fill("Example");
  await page.locator("#last_name").fill("Test");
  if (options.dob !== "") await page.locator("#dob").fill(options.dob === undefined ? "01/31/1990" : options.dob);
  if (options.language) await page.locator("#language").selectOption(options.language);
  await page.locator("#phone").fill("(606) 555-0100");
  await page.locator("#email").fill("example@example.com");
  await page.locator("#ethnicity-group input[value='Prefer not to answer']").check();
  await page.locator("#step-next").click();
  await page.locator("#street").fill("1 Example St");
  await page.locator("#city").fill("Corbin");
  await page.locator("#zip").fill("40701");
  await page.locator("#step-next").click();
  await page.locator("#household_size").waitFor({ state: "visible" });
  await page.locator("#household_size").fill("2");
  await page.locator("#step-next").click();
  await page.locator("#step-next").click();
  await page.locator("#step-next").click();
  await page.locator("#submit-button").waitFor();
}

const port = await freePort();
const server = startServer(port);
const base = `http://127.0.0.1:${port}`;
let browser;

try {
  await waitForServer(port);
  await mkdir(artifacts, { recursive: true });

  const homeHtml = await readFile(path.join(root, "index.html"), "utf8");
  const signupHtml = await readFile(path.join(root, "signup/index.html"), "utf8");
  const recipesHtml = await readFile(path.join(root, "recipes/index.html"), "utf8");
  const robots = await readFile(path.join(root, "robots.txt"), "utf8");
  const moreHelpHtml = await readFile(path.join(root, "more-help/index.html"), "utf8");
  const meatsHtml = await readFile(path.join(root, "meats/index.html"), "utf8");
  const volunteerHtml = await readFile(path.join(root, "volunteer/index.html"), "utf8");
  const sitemap = await readFile(path.join(root, "sitemap.xml"), "utf8");
  check(!homeHtml.includes('content="noindex, nofollow"') && homeHtml.includes('rel="canonical" href="https://fbccorbinpantry.org/"'), "home can be indexed and names its canonical page");
  check(!signupHtml.includes('content="noindex, nofollow"') && signupHtml.includes('href="https://fbccorbinpantry.org/signup"'), "sign-up can be indexed and names its canonical page");
  check(!recipesHtml.includes('content="noindex, nofollow"') && recipesHtml.includes('href="https://fbccorbinpantry.org/recipes"'), "recipes can be indexed and names its canonical page");
  check(!moreHelpHtml.includes('content="noindex, nofollow"') && moreHelpHtml.includes('href="https://fbccorbinpantry.org/more-help"'), "more help can be indexed and names its canonical page");
  check(!meatsHtml.includes('content="noindex, nofollow"') && meatsHtml.includes('href="https://fbccorbinpantry.org/meats"'), "today's meats can be indexed and names its canonical page");
  check(volunteerHtml.includes('content="noindex, nofollow"'), "the volunteer page asks search engines to stay away");
  check(robots.includes("Allow: /") && robots.includes("Sitemap: https://fbccorbinpantry.org/sitemap.xml") && robots.includes("Disallow: /volunteer"), "robots.txt allows the public site and blocks volunteer pages");
  check(!/^Disallow:\s*\/\s*$/m.test(robots), "robots.txt does not block the whole site");
  check(sitemap.includes("https://fbccorbinpantry.org/signup") && !sitemap.includes("/volunteer"), "the sitemap lists the public sign-up page only");
  check(!homeHtml.includes("Pictures of the pantry will be added here"), "photo placeholder is gone");
  check(homeHtml.includes("Inside the pantry"), "gallery heading is on the home page");
  check(homeHtml.includes("fetchpriority=\"high\""), "hero image loads first");
  check((homeHtml.match(/fetchpriority="high"/g) || []).length === 1, "only the hero is high priority");
  check(!/fonts\.google|googletagmanager|google-analytics|cdn\./i.test(homeHtml), "home page has no third-party hosts");
  check(!/<iframe/i.test(homeHtml + signupHtml + recipesHtml), "no embedded map");

  const recipesFile = JSON.parse(await readFile(path.join(root, "data/recipes.json"), "utf8"));
  check(Array.isArray(recipesFile) && recipesFile.length === 0, "recipes.json ships empty");

  const signupJs = await readFile(path.join(root, "js/signup.js"), "utf8");
  const signupUrl = "https://script.google.com/macros/s/AKfycbyXdVrgvfl1haU17w8I2jUh9Uw6aOzsRZAscHDC7a0oiChp2hvr7-SaiE5QuDtG2Ix1eg/exec";
  check(signupJs.includes(signupUrl), "SIGNUP_URL is the Apps Script address");
  check(signupJs.split(signupUrl).length === 2, "SIGNUP_URL appears once in the sign-up script");
  check(!/headers\s*:/.test(signupJs), "fetch sets no custom headers");
  check(signupHtml.includes('name="form_version" value="2"'), "sign-up sends form version 2");
  const signupNames = [...signupHtml.matchAll(/<(?:input|select|textarea)\b[^>]*\bname="([^"]+)"/g)].map((match) => match[1]);
  const expectedNames = [
    "website", "form_version", "form_lang", "first_name", "middle_name", "last_name", "maiden_name", "nickname", "dob", "language", "phone", "phone_type", "email",
    "street", "apt", "city", "state", "county", "zip", "mailing_address", "address_verified", "zip4", "household_size", "household_disability", "household_military",
    "income_monthly", "certify_read", "snap", "benefits", "other_concerns", "dietary", "cooks_holiday_meals",
    "gender", "ethnicity", "marital_status", "education", "employment", "housing_type", "notes"
  ];
  check(JSON.stringify([...new Set(signupNames)].sort()) === JSON.stringify([...expectedNames].sort()), "sign-up names match the intake list");
  const radioCounts = { household_disability: 3, cooks_holiday_meals: 3, phone_type: 2, snap: 4 };
  const nameCounts = {};
  signupNames.forEach((name) => { nameCounts[name] = (nameCounts[name] || 0) + 1; });
  check(expectedNames.every((name) => nameCounts[name] === (radioCounts[name] || 1)), "each sign-up name appears once, except radio groups");
  function optionValues(html, id) {
    const block = html.match(new RegExp(`id="${id}"[\\s\\S]*?</select>`));
    if (!block) return null;
    return [...block[0].matchAll(/<option value="([^"]*)"/g)].map((match) => match[1]).filter(Boolean);
  }
  function boxValues(html, group) {
    const block = html.match(new RegExp(`id="${group}-group"[\\s\\S]*?</fieldset>`));
    if (!block) return null;
    return [...block[0].matchAll(/type="checkbox" value="([^"]*)"/g)].map((match) => match[1]);
  }
  check(JSON.stringify(optionValues(signupHtml, "language")) === JSON.stringify(["English", "Spanish", "Chinese", "Japanese", "French", "Vietnamese", "German", "Arabic", "Swahili", "Ukrainian", "Cantonese", "Other"]), "language choices match");
  check(JSON.stringify(boxValues(signupHtml, "benefits")) === JSON.stringify(["Medicaid", "Medicare", "Social Security", "Veterans", "WIC", "SSDI", "TANF", "Food stamps", "Wellcare", "Prefer not to say", "Other"]), "benefit values match");
  check(JSON.stringify(boxValues(signupHtml, "ethnicity")) === JSON.stringify(["African American/Black", "Asian", "Caucasian/White", "Hispanic/Latino", "Middle Eastern", "Native American", "Pacific Islander", "North African", "Native Alaskan", "Native Hawaiian", "Other Multi-racial", "Prefer not to answer"]), "ethnicity choices match Oasis");
  const countyValues = optionValues(signupHtml, "county") || [];
  check(countyValues.slice(0, 6).join("|") === "Whitley|Knox|Laurel|Bell|McCreary|Clay" && countyValues[countyValues.length - 1] === "x Other State(s)" && !countyValues.includes("Grayson") && countyValues.includes("LaRue"), "county choices put the nearby counties first and leave out Grayson");
  check(signupHtml.includes("Does anyone in your home have a food allergy or special diet?"), "the food question matches its choices");
  check(signupHtml.includes("Is any of this true for anyone in your home right now?"), "the home-situation question matches pregnant and housing");
  check(JSON.stringify(optionValues(signupHtml, "education")) === JSON.stringify(["Grade 0-8", "HS incomplete", "HS/GED", "Trade/Tech", "College incomplete", "2-yr", "4-yr", "Master's", "PhD", "Prefer not to say"]), "education values match");
  check((optionValues(signupHtml, "state") || []).length === 51 && optionValues(signupHtml, "state").includes("KY") && optionValues(signupHtml, "state").includes("DC"), "state list is 50 states plus DC");
  check(!/name="benefits"|name="dietary"|name="ethnicity"|name="other_concerns"/.test(signupHtml.replace(/type="hidden" name="(benefits|dietary|ethnicity|other_concerns)"/g, "")), "checkbox groups are not named on their own");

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

  async function open(pathname, mode, clockIso) {
    const page = await context.newPage();
    if (clockIso) {
      await page.addInitScript((iso) => {
        window.PANTRY_CLOCK = function () { return new Date(iso); };
      }, clockIso);
    }
    if (typeof mode === "string" && mode.indexOf("recipes-") === 0) {
      await page.addInitScript(() => {
        try { sessionStorage.clear(); } catch (error) { /* storage unavailable */ }
      });
    }
    const files = [];
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(String(error)));
    page.on("response", async (response) => {
      try {
        const url = new URL(response.url());
        if (url.hostname !== "127.0.0.1" && url.hostname !== "localhost") return;
        const body = await response.body();
        files.push({ path: url.pathname, bytes: body.length });
      } catch (error) {
        /* body already consumed or request aborted */
      }
    });
    const traffic = await arm(page, mode);
    await page.goto(base + pathname, { waitUntil: "load" });
    await prepare(page);
    return { page, traffic, files, pageErrors };
  }

  const home = await open("/", "block");
  const homeFacts = await home.page.evaluate(() => ({
    hours: window.PANTRY.hours,
    openTime: window.PANTRY.openTime,
    closeTime: window.PANTRY.closeTime,
    address: document.querySelector("[data-pantry='address']").textContent,
    phone: document.querySelector("[data-pantry='phone']").textContent,
    email: document.querySelector("[data-pantry='email']").textContent,
    counties: document.querySelector("[data-pantry='counties']").textContent,
    maps: document.querySelector("[data-pantry='maps']").getAttribute("href"),
    pantry: window.PANTRY
  }));
  check(homeFacts.hours === "Thursdays, 12 to 2 PM", "hours come from the data file");
  check(homeFacts.openTime === "12:00" && homeFacts.closeTime === "14:00", "open and close times stay in the data file");
  await home.page.locator("#next-service-heading").getByText("Open Thursdays, Noon - 2 PM. Closed 5th Thursdays & some holidays").waitFor();
  check((await home.page.locator("#next-service-status").innerText()).includes("Thursdays, 12 to 2 PM"), "a bad schedule feed shows the hours line");
  check(!(await home.page.locator("#next-service").innerText()).includes("Next service:"), "a bad feed does not invent a service date");
  check((await home.page.locator("#next-service-upcoming").count()) === 0, "coming up is not on the page");
  check(homeFacts.address === "401 N. Laurel Ave, Corbin, KY 40701", "address comes from the data file");
  check(homeFacts.phone === "606-528-4738", "phone comes from the data file");
  check(homeFacts.email === "fbccorbinpantry@gmail.com", "email comes from the data file");
  check(homeFacts.counties === "Knox, Whitley, and Laurel counties", "counties come from the data file");
  check(homeHtml.includes("401 N. Laurel Ave, Corbin, KY 40701") && homeHtml.includes("606-528-4738") && homeHtml.includes("Knox, Whitley, and Laurel counties") && homeHtml.includes("fbccorbinpantry@gmail.com"), "address, phone, email, and counties are in the page itself");
  check(
    homeFacts.maps === "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(homeFacts.address),
    "maps link is a plain Google Maps search"
  );
  check((await home.page.locator("iframe").count()) === 0, "home has no iframe");
  const homeText = await home.page.locator("body").innerText();
  check(homeText.includes("Need help with bills, rent, or health care?"), "home links to more help");
  check(homeText.includes("since 1990"), "about text includes 1990");
  check(homeText.includes("1,100"), "about text includes 1,100 families");
  check(homeText.includes("2,000"), "about text includes 2,000 people");
  check(homeText.includes("Blessing Box"), "about text includes the Blessing Box");
  check(homeText.includes("You can get TEFAP food if your household makes this much or less."), "TEFAP words are kind and plain");
  check(homeText.includes("This chart is also posted at the pantry."), "the TEFAP chart is also posted at the pantry");
  check(!homeHtml.includes("$2,461"), "the home page does not hard-code the income numbers");
  const tefap = await home.page.evaluate(() => {
    function money(amount) {
      return "$" + String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }
    const chart = window.PANTRY.tefapMonthly.map(money);
    const cells = [...document.querySelectorAll("#tefap-chart tbody tr")].map((row) => [...row.children].map((cell) => cell.textContent.trim()));
    return {
      year: window.PANTRY.tefapYear,
      extra: window.PANTRY.tefapExtra,
      chart,
      cells,
      headers: [...document.querySelectorAll("#tefap-chart thead th")].map((cell) => cell.textContent.trim())
    };
  });
  const expectedRows = tefap.chart.map((amount, index) => [String(index + 1), amount]);
  expectedRows.push(["Each extra person", "Add $" + String(tefap.extra).replace(/\B(?=(\d{3})+(?!\d))/g, ",")]);
  check(tefap.year === 2026 && JSON.stringify(tefap.headers) === JSON.stringify(["Household size", "Monthly income before taxes"]) && JSON.stringify(tefap.cells) === JSON.stringify(expectedRows), "the income table renders from the config");
  check(homeText.includes("Bring your pantry card if you have one."), "what to bring uses the approved line");
  check(homeText.includes("Park in the lot at the end of N Bell Ave"), "getting here uses the approved sentence");
  check(homeText.includes("Come in and take a number."), "inside steps start with taking a number");
  check(homeText.includes("red dot for 5 or more."), "inside steps include the ticket sizes");
  check((await home.page.locator("a.button[href='/signup']").count()) >= 1, "sign-up button points at /signup");
  const donateLink = home.page.locator("#donate-slot a.button");
  const donateHref = "https://forms.ministryforms.net/viewForm.aspx?formid=be0382f8-d34b-4098-b5ba-e1b89a0f304e&fundId=174151";
  check((await donateLink.count()) === 1, "donate is a link");
  check((await donateLink.innerText()).startsWith("Donate"), "donate button says Donate");
  check((await donateLink.getAttribute("href")) === donateHref, "donate link is the church giving form");
  check((await donateLink.getAttribute("target")) === "_blank" && String(await donateLink.getAttribute("rel")).includes("noopener"), "donate opens in a new tab");
  const donateHint = await home.page.evaluate(() => {
    function channel(value) {
      const part = value / 255;
      return part <= 0.04045 ? part / 12.92 : Math.pow((part + 0.055) / 1.055, 2.4);
    }
    function luminance(rgb) {
      const parts = rgb.match(/\d+/g).map(Number);
      return 0.2126 * channel(parts[0]) + 0.7152 * channel(parts[1]) + 0.0722 * channel(parts[2]);
    }
    const hint = document.querySelector("#donate-slot .donate-hint");
    const style = getComputedStyle(hint);
    let background = style.backgroundColor;
    let node = hint;
    while (node && (background === "rgba(0, 0, 0, 0)" || background === "transparent")) {
      node = node.parentElement;
      background = node ? getComputedStyle(node).backgroundColor : background;
    }
    const textLum = luminance(style.color);
    const bgLum = luminance(background);
    const lighter = Math.max(textLum, bgLum);
    const darker = Math.min(textLum, bgLum);
    return {
      shown: hint.textContent,
      config: window.PANTRY.donateHint,
      size: parseFloat(style.fontSize),
      color: style.color,
      background: background,
      contrast: (lighter + 0.05) / (darker + 0.05)
    };
  });
  check(donateHint.shown === donateHint.config && donateHint.shown.includes("Tap One-time to give just once."), "the donate note comes from the data file");
  check(Math.abs(donateHint.size - (15 - (2 * 96 / 72))) < 0.2, `the donate note is 2pt smaller (${donateHint.size.toFixed(2)}px)`);
  check(donateHint.color === "rgb(29, 78, 216)" && donateHint.contrast >= 4.5, `the donate note is blue at ${donateHint.contrast.toFixed(2)}:1 on ${donateHint.background}`);
  const brand = await home.page.evaluate(() => {
    function channel(value) {
      const part = value / 255;
      return part <= 0.04045 ? part / 12.92 : Math.pow((part + 0.055) / 1.055, 2.4);
    }
    function luminance(rgb) {
      const parts = rgb.match(/\d+/g).map(Number);
      return 0.2126 * channel(parts[0]) + 0.7152 * channel(parts[1]) + 0.0722 * channel(parts[2]);
    }
    function ratio(a, b) {
      const lighter = Math.max(luminance(a), luminance(b));
      const darker = Math.min(luminance(a), luminance(b));
      return (lighter + 0.05) / (darker + 0.05);
    }
    const body = getComputedStyle(document.body);
    const header = getComputedStyle(document.querySelector(".site-header"));
    const brandLink = getComputedStyle(document.querySelector(".brand"));
    const button = getComputedStyle(document.querySelector("#donate-slot a.button"));
    const link = getComputedStyle(document.querySelector(".ministry a"));
    return {
      alt: document.querySelector(".brand-logo").alt,
      body: ratio(body.color, body.backgroundColor),
      header: ratio(brandLink.color, header.backgroundColor),
      button: ratio(button.color, button.backgroundColor),
      link: ratio(link.color, body.backgroundColor),
      bodyColor: body.color,
      bodyBg: body.backgroundColor,
      headerBg: header.backgroundColor,
      buttonBg: button.backgroundColor,
      linkColor: link.color
    };
  });
  check(brand.alt === "First Baptist Church of Corbin cross logo", "the header shows the church cross");
  check(brand.bodyColor === "rgb(0, 0, 0)" && brand.bodyBg === "rgb(255, 255, 255)" && brand.body >= 4.5, `black text on white is ${brand.body.toFixed(2)}:1`);
  check(brand.headerBg === "rgb(151, 76, 138)" && brand.header >= 4.5, `white header text on purple is ${brand.header.toFixed(2)}:1`);
  check(brand.buttonBg === "rgb(151, 76, 138)" && brand.button >= 4.5, `white Donate text on purple is ${brand.button.toFixed(2)}:1`);
  check(brand.linkColor === "rgb(151, 76, 138)" && brand.link >= 4.5, `purple links on white are ${brand.link.toFixed(2)}:1`);
  check((await home.page.locator(".hero img").getAttribute("alt")).includes("vegetables and fruit"), "hero alt text");
  check((await home.page.locator(".gallery img").count()) === 5, "gallery has the other five photos");
  const lazy = await home.page.locator(".gallery img").evaluateAll((imgs) => imgs.every((img) => img.getAttribute("loading") === "lazy" && img.getAttribute("decoding") === "async" && img.alt.trim().length > 10));
  check(lazy, "gallery images are lazy and have alt text");
  await home.page.locator(".hero img").evaluate((img) => img.decode());
  const initialFiles = home.files.slice();
  async function homeThroughDonate(width, filename) {
    await home.page.setViewportSize({ width, height: 844 });
    const height = await home.page.locator("#donate-slot").evaluate((el) => Math.ceil(el.getBoundingClientRect().bottom + window.scrollY + 12));
    await home.page.screenshot({
      path: path.join(artifacts, filename),
      fullPage: true,
      clip: { x: 0, y: 0, width, height }
    });
  }
  await home.page.setViewportSize({ width: 390, height: 844 });
  await noOverflow(home.page, "home 390");
  const calendarContrast = await home.page.evaluate(() => {
    function channel(value) {
      const part = value / 255;
      return part <= 0.04045 ? part / 12.92 : Math.pow((part + 0.055) / 1.055, 2.4);
    }
    function luminance(rgb) {
      const parts = rgb.match(/\d+/g).map(Number);
      return 0.2126 * channel(parts[0]) + 0.7152 * channel(parts[1]) + 0.0722 * channel(parts[2]);
    }
    function ratio(a, b) {
      const lighter = Math.max(luminance(a), luminance(b));
      const darker = Math.min(luminance(a), luminance(b));
      return (lighter + 0.05) / (darker + 0.05);
    }
    const cell = document.querySelector("#month-calendar td:not(.cal-open):not(.cal-closed):not(.cal-sunday):not(.cal-empty)");
    const panel = getComputedStyle(document.getElementById("month-calendar"));
    const cellStyle = getComputedStyle(cell);
    return {
      borderVsPanel: ratio(cellStyle.borderTopColor, panel.backgroundColor),
      borderVsCell: ratio(cellStyle.borderTopColor, cellStyle.backgroundColor),
      cellVsPanel: ratio(cellStyle.backgroundColor, panel.backgroundColor),
      numberVsCell: ratio(cellStyle.color, cellStyle.backgroundColor),
      number: cellStyle.color
    };
  });
  check(calendarContrast.borderVsPanel >= 3 && calendarContrast.borderVsCell >= 3, `calendar border is ${calendarContrast.borderVsPanel.toFixed(2)}:1 on the panel and ${calendarContrast.borderVsCell.toFixed(2)}:1 on the day`);
  check(calendarContrast.number === "rgb(0, 0, 0)" && calendarContrast.numberVsCell >= 4.5, `calendar numbers are ${calendarContrast.numberVsCell.toFixed(2)}:1 on the day`);
  check(calendarContrast.cellVsPanel > 1, `calendar day is ${calendarContrast.cellVsPanel.toFixed(2)}:1 against the panel`);
  await home.page.locator("#month-calendar").screenshot({ path: path.join(artifacts, "calendar_390.png") });
  await home.page.locator("#where-we-are").screenshot({ path: path.join(artifacts, "where_we_are_390.png") });
  await home.page.locator("#getting-here").screenshot({ path: path.join(artifacts, "getting_here_390.png") });
  await home.page.locator("#phone-block").screenshot({ path: path.join(artifacts, "phone_block_390.png") });
  await homeThroughDonate(390, "home_390.png");
  await home.page.locator("#donate-slot").scrollIntoViewIfNeeded();
  await home.page.locator("#donate-slot").screenshot({ path: path.join(artifacts, "donate_390.png") });
  await home.page.locator("#who-can-come").screenshot({ path: path.join(artifacts, "who_can_come_390.png") });
  await home.page.setViewportSize({ width: 1280, height: 800 });
  await noOverflow(home.page, "home 1280 early");
  await home.page.locator("#month-calendar").screenshot({ path: path.join(artifacts, "calendar_1280.png") });
  await homeThroughDonate(1280, "home_1280.png");
  await home.page.locator("#donate-slot").scrollIntoViewIfNeeded();
  await home.page.locator("#donate-slot").screenshot({ path: path.join(artifacts, "donate_1280.png") });
  await home.page.setViewportSize({ width: 375, height: 812 });
  await noOverflow(home.page, "home 375");
  await fontAndTargets(home.page, "home");
  await axe(home.page, "home");
  const mapImages = home.page.locator("#getting-here img");
  check((await mapImages.nth(0).getAttribute("loading")) === "lazy", "area map is lazy");
  check((await mapImages.nth(1).getAttribute("loading")) === "lazy", "close-up map is lazy");
  for (let i = 0; i < 2; i++) {
    await mapImages.nth(i).scrollIntoViewIfNeeded();
    await mapImages.nth(i).evaluate((img) => img.decode());
  }
  async function sectionShot(selector, filename) {
    const box = await home.page.locator(selector).evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return {
        y: Math.max(0, rect.top + window.scrollY - 8),
        height: rect.height + 24
      };
    });
    await home.page.screenshot({
      path: path.join(artifacts, filename),
      fullPage: true,
      clip: { x: 0, y: box.y, width: 375, height: box.height }
    });
  }
  await sectionShot("#getting-here", "home_getting_here_v2_375.png");
  await sectionShot("#once-inside", "home_once_inside_v2_375.png");
  await sectionShot("#next-service", "home_schedule_fallback_375.png");
  const scheduleCases = await home.page.evaluate(() => {
    const api = window.PantrySchedule;
    const open = "12:00";
    const close = "14:00";
    const feed = {
      calendar: true,
      days: [
        { date: "2026-12-10", open: true },
        { date: "not-a-date", open: true },
        { date: "2026-12-17", open: true },
        { date: "2026-12-24", open: false, reason: "Christmas Eve" },
        { date: "2026-12-31", open: false, reason: "5th Thursday" },
        { date: "2027-01-07", open: true },
        { date: "2027-01-14", open: false, reason: "" }
      ]
    };
    const at = (iso, source) => api.describe(source || feed, new Date(iso), open, close);
    return {
      friday: at("2026-12-04T20:00:00Z"),
      wednesday: at("2026-12-09T15:00:00Z"),
      beforeOpen: at("2026-12-10T14:45:00Z"),
      openNow: at("2026-12-10T17:30:00Z"),
      afterClose: at("2026-12-10T19:05:00Z"),
      closedNext: at("2026-12-18T15:00:00Z"),
      pacific: at("2026-12-10T03:00:00Z"),
      nocal: at("2026-12-04T20:00:00Z", { calendar: false, days: [{ date: "2026-12-10", open: true }] }),
      none: api.describe({ ok: true, service: "pantry-signup" }, new Date("2026-12-04T20:00:00Z"), open, close),
      blank: at("2026-12-18T15:00:00Z", { calendar: true, days: [{ date: "2026-12-24", open: false, reason: "   " }, { date: "2027-01-07", open: true }] }),
      openFifth: at("2026-12-18T15:00:00Z", {
        calendar: true,
        days: [
          { date: "2026-12-10", open: true },
          { date: "2026-12-17", open: true },
          { date: "2026-12-24", open: false, reason: "Christmas Eve" },
          { date: "2026-12-31", open: true },
          { date: "2027-01-07", open: true }
        ]
      }),
      openFifthMonth: api.buildMonth(2026, 12, {
        calendar: true,
        days: [
          { date: "2026-12-24", open: false, reason: "Christmas Eve" },
          { date: "2026-12-31", open: true }
        ]
      }, new Date("2026-12-18T15:00:00Z"), "10:30 AM"),
      live: api.describe({
        tz: "America/New_York",
        generated: "2026-12-04T23:57:19-05:00",
        calendar: true,
        days: [
          { date: "2026-12-10", open: true },
          { date: "2026-12-17", open: true },
          { date: "2026-12-24", open: true },
          { date: "2026-12-31", open: false, reason: "5th Thursday" },
          { date: "2027-01-07", open: true }
        ]
      }, new Date("2026-12-04T23:57:19-05:00"), open, close),
      liveMonth: api.buildMonth(2026, 12, {
        tz: "America/New_York",
        generated: "2026-12-04T23:57:19-05:00",
        calendar: true,
        days: [
          { date: "2026-12-10", open: true },
          { date: "2026-12-17", open: true },
          { date: "2026-12-24", open: true },
          { date: "2026-12-31", open: false, reason: "5th Thursday" },
          { date: "2027-01-07", open: true }
        ]
      }, new Date("2026-12-04T23:57:19-05:00"), "10:30 AM"),
      holidayMonth: api.buildMonth(2026, 12, {
        calendar: true,
        days: [{ date: "2026-12-24", open: false, reason: "Christmas Eve" }]
      }, new Date("2026-12-04T23:57:19-05:00"), "10:30 AM"),
      pastMonth: api.buildMonth(2026, 12, {
        calendar: true,
        days: [
          { date: "2026-12-31", open: true },
          { date: "2027-01-07", open: true }
        ]
      }, new Date("2026-12-31T15:00:00Z"), "10:30 AM"),
      clocks: api.formatClock("12:00") + "|" + api.formatClock("14:00") + "|" + api.formatClock("09:30"),
      regular: api.regularLine("12:00", "14:00"),
      regularLater: api.regularLine("13:30", "15:00"),
      eastern: api.easternParts(new Date("2026-12-10T14:45:00Z"))
    };
  });
  check(scheduleCases.clocks === "noon|2 PM|9:30 AM", "clock times read noon, 2 PM, and 9:30 AM");
  check(scheduleCases.regular === "Open Thursdays, Noon - 2 PM. Closed 5th Thursdays & some holidays", "noon starts the regular schedule line");
  check(scheduleCases.regularLater === "Open Thursdays, 1:30 PM - 3 PM. Closed 5th Thursdays & some holidays", "other start times stay on the regular schedule line");
  check(scheduleCases.eastern.ymd === "2026-12-10" && scheduleCases.eastern.hour === 9 && scheduleCases.eastern.minute === 45, "Eastern time ignores the computer zone");
  check(scheduleCases.friday.date === "2026-12-10" && scheduleCases.friday.countdown === "in 6 days" && scheduleCases.friday.headingDate === "Thursday, Dec 10", "Friday points at Thursday six days later");
  check(scheduleCases.friday.closed.length === 0, "later closures are not listed before the next open day");
  check(scheduleCases.wednesday.countdown === "tomorrow", "Wednesday says tomorrow");
  check(scheduleCases.beforeOpen.countdown === "today, starts in 2 hours 15 minutes", "morning countdown counts hours and minutes");
  check(scheduleCases.openNow.countdown === "open now until 2 PM", "midday says open now");
  check(scheduleCases.afterClose.date === "2026-12-17", "after 2 PM the next Thursday is used");
  check(scheduleCases.closedNext.date === "2027-01-07", "closed Thursdays are skipped");
  check(scheduleCases.openFifth.date === "2026-12-31", "an open 5th Thursday is the next service");
  check(scheduleCases.openFifth.closed.indexOf("Closed Dec 24 for Christmas Eve") !== -1, "Christmas Eve stays closed before the open 5th Thursday");
  check(scheduleCases.openFifth.closed.join(" ").indexOf("Dec 31") === -1, "an open 5th Thursday is not listed as closed");
  check(scheduleCases.closedNext.closed.indexOf("Closed Dec 24 for Christmas Eve") !== -1, "Christmas Eve is named");
  check(scheduleCases.closedNext.closed.indexOf("Closed Dec 31 (5th Thursday of the month)") !== -1, "5th Thursday uses the month wording");
  check(scheduleCases.pacific.countdown === "tomorrow" && scheduleCases.pacific.date === "2026-12-10", "a Pacific evening still follows Eastern dates");
  check(scheduleCases.nocal.ok === true && scheduleCases.nocal.calendarMissing === true, "a missing calendar still has a next day");
  check(scheduleCases.none.ok === false, "a feed with no days does not invent a date");
  check(scheduleCases.blank.closed.indexOf("Closed Dec 24") !== -1, "a blank reason stays plain");
  check(scheduleCases.live.date === "2026-12-10" && scheduleCases.live.countdown === "in 6 days", "the live feed shape still picks Dec 10");
  const december = scheduleCases.liveMonth;
  const byLabel = {};
  december.weeks.forEach((week) => week.forEach((cell) => {
    if (cell) byLabel[cell.ymd] = cell;
  }));
  check(byLabel["2026-12-03"].kind === "open" && byLabel["2026-12-10"].kind === "open" && byLabel["2026-12-24"].kind === "open", "Thursdays in weeks 1 to 4 are open");
  check(byLabel["2026-12-31"].kind === "closed" && byLabel["2026-12-31"].reason === "5th Thursday", "the 5th Thursday is closed by the rule");
  check(byLabel["2026-12-31"].label === "Thursday, December 31: closed, 5th Thursday", "a closed Thursday label includes the reason");
  check(byLabel["2026-12-06"].kind === "sunday" && byLabel["2026-12-06"].label === "Sunday, December 6: worship 10:30 AM", "Sundays invite people to worship");
  check(byLabel["2026-12-04"].today === true, "today is marked from Eastern time");
  check(byLabel["2026-12-10"].label === "Thursday, December 10: open", "open Thursday labels include the date");
  const holiday = {};
  scheduleCases.holidayMonth.weeks.forEach((week) => week.forEach((cell) => {
    if (cell) holiday[cell.ymd] = cell;
  }));
  check(holiday["2026-12-24"].kind === "closed" && holiday["2026-12-24"].reason === "Christmas Eve", "a feed closure overrides a normal Thursday");
  check(holiday["2026-12-31"].kind === "closed" && holiday["2026-12-31"].reason === "5th Thursday", "a 5th Thursday with no feed entry stays closed");
  const openedFifth = {};
  scheduleCases.openFifthMonth.weeks.forEach((week) => week.forEach((cell) => {
    if (cell) openedFifth[cell.ymd] = cell;
  }));
  check(openedFifth["2026-12-31"].kind === "open" && openedFifth["2026-12-31"].label === "Thursday, December 31: open", "a feed open:true makes a 5th Thursday open");
  check(openedFifth["2026-12-24"].kind === "closed" && openedFifth["2026-12-24"].reason === "Christmas Eve", "Christmas Eve stays closed beside an open 5th Thursday");
  const pastDays = {};
  scheduleCases.pastMonth.weeks.forEach((week) => week.forEach((cell) => {
    if (cell) pastDays[cell.ymd] = cell;
  }));
  check(pastDays["2026-12-24"].kind === "closed" && pastDays["2026-12-24"].reason === "Christmas Eve", "a past Thursday missing from the feed uses the pastDays override");
  check(pastDays["2026-12-24"].label === "Thursday, December 24: closed, Christmas Eve", "the past Christmas Eve label stays closed");
  check(pastDays["2026-12-31"].kind === "open" && pastDays["2026-12-31"].label === "Thursday, December 31: open", "December 31 stays open from the feed");
  check(pastDays["2026-12-10"].kind === "open", "a past Thursday with no override still follows the Thursday rule");
  const firstView = initialFiles.filter((file) => !/\/images\/(grocery-bags|milk-fridge|bread-table|walk-in-fridge|carts-room)-/.test(file.path));
  const weight = firstView.reduce((sum, file) => sum + file.bytes, 0);
  console.log("first-view bytes:", weight);
  firstView
    .sort((a, b) => b.bytes - a.bytes)
    .forEach((file) => console.log(`  ${file.bytes}\t${file.path}`));
  check(weight > 0 && weight < 250000, `first view stays light (${weight} bytes)`);
  check(firstView.some((file) => file.path.includes("produce-room-800.webp")), "phone hero is the small WebP");
  check(!firstView.some((file) => file.path.includes("produce-room-1600")), "phone did not need the large hero");
  const mapLookahead = initialFiles.filter((file) => /\/images\/(area-map|map)(\.|-)/.test(file.path));
  const mapBytes = mapLookahead.reduce((sum, file) => sum + file.bytes, 0);
  console.log("map lookahead bytes:", mapBytes, mapLookahead.map((file) => file.path).join(", ") || "none");
  check(mapBytes < 80000, `map files in the first load stay small (${mapBytes} bytes)`);
  check(home.traffic.posts.length === 0 && home.traffic.blocked.length === 0, "home did not call Google");
  await home.page.close();

  const nextService = await open("/", "schedule-next", "2026-12-04T20:00:00Z");
  await nextService.page.locator("#next-service-heading").getByText("Next service:").waitFor();
  await nextService.page.locator("#next-service-count").getByText("in 6 days").waitFor();
  check((await nextService.page.locator("#next-service").innerText()).includes("Coming up") === false, "the next service block has no coming up list");
  check((await nextService.page.locator("#cal-caption").textContent()) === "December 2026", "the calendar opens on the current month");
  check((await nextService.page.locator("#cal-table-caption").textContent()) === "December 2026", "the table still names the month");
  check(((await nextService.page.locator("#cal-heading").getAttribute("class")) || "").includes("visually-hidden"), "the Calendar heading is for screen readers");
  check((await nextService.page.locator("#cal-prev").getAttribute("aria-label")) === "Previous month" && (await nextService.page.locator("#cal-next").getAttribute("aria-label")) === "Next month", "month buttons keep their names");
  const monthNav = await nextService.page.locator(".cal-nav > *").evaluateAll((nodes) => nodes.map((node) => {
    const rect = node.getBoundingClientRect();
    return { top: rect.top, left: rect.left, width: rect.width, height: rect.height };
  }));
  check(monthNav.length === 3 && monthNav[0].left < monthNav[1].left && monthNav[1].left < monthNav[2].left && Math.abs(monthNav[0].top - monthNav[2].top) <= 4, "the month sits between the arrow buttons");
  check(monthNav[0].width >= 44 && monthNav[0].height >= 44 && monthNav[2].width >= 44 && monthNav[2].height >= 44, "month buttons are at least 44 pixels");
  check((await nextService.page.locator("td").filter({ hasText: "Thursday, December 10: open" }).count()) === 1, "December 10 is labeled open");
  check((await nextService.page.locator("td").filter({ hasText: "Thursday, December 31: closed, 5th Thursday" }).count()) === 1, "December 31 is labeled closed");
  const openFifth = await open("/", "schedule-open-fifth", "2026-12-18T15:00:00Z");
  await openFifth.page.setViewportSize({ width: 390, height: 844 });
  await openFifth.page.locator("#next-service-heading").getByText("Thursday, Dec 31").waitFor();
  check((await openFifth.page.locator("td").filter({ hasText: "Thursday, December 24: closed, Christmas Eve" }).count()) === 1, "December 24 is labeled closed for Christmas Eve");
  check((await openFifth.page.locator("td.cal-open").filter({ hasText: "Thursday, December 31: open" }).count()) === 1, "December 31 shows the open check");
  await openFifth.page.locator("#month-calendar").scrollIntoViewIfNeeded();
  await openFifth.page.screenshot({ path: path.join(artifacts, "calendar_dec_open_fifth_390.png"), fullPage: false });
  await axe(openFifth.page, "open fifth Thursday");
  await openFifth.page.close();
  const afterEve = await open("/", "schedule-after-eve", "2026-12-31T15:00:00Z");
  await afterEve.page.setViewportSize({ width: 390, height: 844 });
  await afterEve.page.locator("#next-service-heading").getByText("Thursday, Dec 31").waitFor();
  check((await afterEve.page.locator("td.cal-closed").filter({ hasText: "Thursday, December 24: closed, Christmas Eve" }).count()) === 1, "December 24 stays closed after the feed drops it");
  check((await afterEve.page.locator("td").filter({ hasText: "Thursday, December 24: open" }).count()) === 0, "December 24 is not shown open after it has gone by");
  check((await afterEve.page.locator("td.cal-open").filter({ hasText: "Thursday, December 31: open" }).count()) === 1, "December 31 still shows the open check");
  await afterEve.page.locator("#month-calendar").scrollIntoViewIfNeeded();
  await afterEve.page.screenshot({ path: path.join(artifacts, "calendar_dec_after_eve_390.png"), fullPage: false });
  await afterEve.page.setViewportSize({ width: 320, height: 700 });
  await noOverflow(afterEve.page, "after Christmas Eve calendar 320");
  await afterEve.page.setViewportSize({ width: 1280, height: 800 });
  await afterEve.page.locator("#month-calendar").screenshot({ path: path.join(artifacts, "calendar_dec_after_eve_1280.png") });
  await axe(afterEve.page, "past Christmas Eve calendar");
  await afterEve.page.close();
  check((await nextService.page.locator("td").filter({ hasText: "Sunday, December 6: worship 10:30 AM" }).count()) === 1, "December 6 is labeled for worship");
  check((await nextService.page.locator("#cal-closed").count()) === 0, "the calendar has no closed-days list");
  check((await nextService.page.locator("#month-calendar").innerText()).includes("Dec 31: closed") === false, "the closed reason is not repeated under the grid");
  const legendText = await nextService.page.locator("#cal-legend").innerText();
  check(legendText.includes("Open, noon to 2 PM") && legendText.includes("Closed") && legendText.includes("Sunday worship: Sunday School 9:30 AM, Worship 10:30 AM"), "the legend names each mark");
  check(!/Green\s*=|Red\s*=|Purple\s*=/.test(legendText), "the legend does not spell out the colors");
  const swatches = await nextService.page.locator("#cal-legend .cal-swatch").evaluateAll((nodes) => nodes.map((node) => ({
    hidden: node.getAttribute("aria-hidden"),
    kind: node.className,
    mark: node.textContent.trim(),
    hasCross: !!node.querySelector("svg")
  })));
  check(swatches.length === 3 && swatches.every((swatch) => swatch.hidden === "true"), "legend swatches are decorative");
  check(swatches[0].kind.includes("cal-open") && swatches[0].mark === "✓" && swatches[1].kind.includes("cal-closed") && swatches[1].mark === "✕" && swatches[2].kind.includes("cal-sunday") && swatches[2].hasCross, "swatches show a check, an X, and the worship mark");
  const sameFill = await nextService.page.evaluate(() => {
    function fill(selector) {
      return getComputedStyle(document.querySelector(selector)).backgroundColor;
    }
    return fill(".month-cal td.cal-open") === fill(".cal-swatch.cal-open")
      && fill(".month-cal td.cal-closed") === fill(".cal-swatch.cal-closed")
      && fill(".month-cal td.cal-sunday") === fill(".cal-swatch.cal-sunday");
  });
  check(sameFill, "swatches use the same fills as the calendar days");
  const legendAt375 = await legendLayout(nextService.page);
  check(Math.abs(legendAt375[0].top - legendAt375[1].top) <= 4, "open and closed share a legend row");
  check(legendAt375[2].top >= legendAt375[0].bottom - 1 && legendAt375[2].top >= legendAt375[1].bottom - 1, "sunday worship is on its own row");
  check((await nextService.page.locator(".cal-invite").innerText()).includes("whether or not you attend church"), "pantry welcome does not depend on church");
  check((await nextService.page.locator("a[data-pantry='church']").first().getAttribute("href")) === "http://www.corbinfbc.org/", "the church name links to the church site");
  await nextService.page.locator("#cal-next").click();
  check((await nextService.page.locator("#cal-caption").textContent()) === "January 2027", "next month moves the grid");
  await nextService.page.locator("#cal-prev").click();
  await nextService.page.setViewportSize({ width: 360, height: 740 });
  await noOverflow(nextService.page, "calendar 360");
  await nextService.page.setViewportSize({ width: 375, height: 812 });
  const when = await nextService.page.locator("#next-service-heading time").evaluate((el) => ({
    text: el.textContent,
    datetime: el.getAttribute("datetime")
  }));
  check(when.datetime === "2026-12-10" && when.text === "Thursday, Dec 10", "the date is a real time element");
  check((await nextService.page.locator("#next-service-count").getAttribute("aria-live")) === null, "the countdown is not a live region");
  const regularHours = "Open Thursdays, Noon - 2 PM. Closed 5th Thursdays & some holidays";
  check((await nextService.page.locator("#next-service-regular").textContent()) === regularHours, "the regular schedule line uses James's wording");
  check((await nextService.page.locator("#hours-faq").textContent()) === regularHours, "the FAQ repeats the regular hours");
  await nextService.page.setViewportSize({ width: 320, height: 700 });
  await noOverflow(nextService.page, "next service 320");
  const legendAt320 = await legendLayout(nextService.page);
  const openClosedBottom = Math.max(legendAt320[0].bottom, legendAt320[1].bottom);
  check(legendAt320[2].top >= openClosedBottom - 1, "sunday worship stays below open and closed at 320");
  check(legendAt320[0].left < legendAt320[1].left || legendAt320[1].top >= legendAt320[0].bottom - 1, "open and closed sit together or wrap");
  await nextService.page.setViewportSize({ width: 1280, height: 800 });
  await noOverflow(nextService.page, "next service desktop");
  await nextService.page.setViewportSize({ width: 375, height: 812 });
  await axe(nextService.page, "next service");
  const nextBox = await nextService.page.locator("#next-service").evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return { y: Math.max(0, rect.top + window.scrollY - 8), height: rect.height + 24 };
  });
  await nextService.page.screenshot({
    path: path.join(artifacts, "home_next_service_375.png"),
    fullPage: true,
    clip: { x: 0, y: nextBox.y, width: 375, height: nextBox.height }
  });
  const calBox = await nextService.page.locator("#month-calendar").evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return { y: Math.max(0, rect.top + window.scrollY - 8), height: rect.height + 24 };
  });
  await nextService.page.screenshot({
    path: path.join(artifacts, "home_calendar_375.png"),
    fullPage: true,
    clip: { x: 0, y: calBox.y, width: 375, height: Math.min(calBox.height, 1400) }
  });
  await nextService.page.close();

  const signup = await open("/signup", "block");
  const rules = await signup.page.evaluate(() => {
    const api = window.PantrySignup;
    const today = new Date(2026, 11, 5);
    return {
      badMonth: api.dobIssue("19/66/2044", today),
      leapNo: api.dobIssue("02/29/2023", today),
      leapYes: api.isValidDob("02/29/2024", today),
      april: api.dobIssue("04/31/2000", today),
      oldYear: api.dobIssue("12/31/1899", today),
      future: api.dobIssue("12/06/2026", today),
      todayOk: api.isValidDob("12/05/2026", today),
      accepted: api.isValidDob("01/15/1980", today),
      year1900: api.isValidDob("01/01/1900", today),
      incomplete: api.dobIssue("04/", today),
      empty: api.dobIssue("", today),
      digits: api.formatDob("05101985"),
      pasted: api.formatDob("5/10/1985"),
      partial: api.formatDob("0510"),
      backspace: api.formatDob("05", "05/"),
      clampMonth: api.formatDob("4"),
      clampDay: api.formatDob("124"),
      keepOne: api.formatDob("1"),
      keepThree: api.formatDob("123"),
      keepBad: api.formatDob("19/66/2044"),
      monthEs: window.signupStrings("es").errors.dobMonth,
      dayEs: window.signupStrings("es").errors.dobDay,
      yearEs: window.signupStrings("es").errors.dobYear,
      phone: api.cleanPhone("(606) 555-0100"),
      phoneLong: api.cleanPhone("1-606-555-0100"),
      phoneBad: api.phoneOk("555"),
      phoneEmpty: api.phoneOk(""),
      phoneFmt: api.formatPhone("6065284738"),
      phonePaste: api.formatPhone("+1 606-528-4738"),
      phoneBack: api.formatPhone("(606) 528", "(606) 528-"),
      phoneSame: api.suggestionDiffers(
        { street: "1  Example   St", apt: "", city: "Corbin", state: "KY", zip: "40701" },
        { street: "1 EXAMPLE ST", apt: "", city: "CORBIN", state: "ky", zip5: "40701", zip4: "1234" }
      ),
      phoneDiff: api.suggestionDiffers(
        { street: "1 Example St", apt: "", city: "Corbin", state: "KY", zip: "40701" },
        { street: "1 EXAMPLE STREET", apt: "", city: "CORBIN", state: "KY", zip5: "40701", zip4: "1234" }
      ),
      titled: api.titleAddress("401 N LAUREL AVE"),
      phoneEs: window.signupStrings("es").errors.phone,
      foundEs: window.signupStrings("es").addressCheck.found,
      unitEs: window.signupStrings("es").addressCheck.unit,
      income: api.parseIncome("$1,234.50").value,
      incomeBad: api.parseIncome("12.345").ok,
      joined: api.joinChecks(["WIC", "Food stamps"])
    };
  });
  check(rules.badMonth === "month" && rules.leapNo === "day" && rules.leapYes === true && rules.april === "day" && rules.oldYear === "year" && rules.future === "future" && rules.todayOk === true && rules.accepted === true && rules.year1900 === true && rules.incomplete === "incomplete" && rules.empty === "", "birth dates check the month, the day, the year, and the future");
  check(rules.digits === "05/10/1985" && rules.pasted === "05/10/1985" && rules.partial === "05/10/" && rules.backspace === "0" && rules.clampMonth === "04/" && rules.clampDay === "12/04/" && rules.keepOne === "1" && rules.keepThree === "12/3" && rules.keepBad === "19/66/2044", "the birth date formatter adds slashes and handles paste and backspace");
  check(rules.monthEs === "Revise el mes. Debe ser del 01 al 12." && rules.dayEs === "Ese día no está en ese mes." && rules.yearEs === "Revise el año.", "Spanish birth date errors are in the language file");
  check(rules.phone === "6065550100" && rules.phoneLong === "6065550100" && rules.phoneBad === false && rules.phoneEmpty === true, "phone cleaning keeps 10 digits");
  check(rules.phoneFmt === "(606) 528-4738" && rules.phonePaste === "(606) 528-4738" && rules.phoneBack === "(606) 52", "phone numbers format as they are typed, pasted, and deleted");
  check(rules.phoneSame === false && rules.phoneDiff === true && rules.titled === "401 N Laurel Ave", "the same address ignores capitals, extra spaces, and ZIP+4");
  check(rules.phoneEs === "Escriba un número de teléfono de 10 dígitos." && rules.foundEs === "Encontramos esta dirección:" && rules.unitEs === "¿Tiene un número de apartamento o unidad? Agréguelo arriba.", "Spanish phone and address text is in the language file");
  check(signupJs.includes("var ADDRESS_CHECK_ENABLED = true"), "address check starts on");
  check(rules.income === 1234.5 && rules.incomeBad === false, "income parsing allows a dollar sign and commas");
  check(rules.joined === "WIC|Food stamps", "checked boxes join with a bar");
  check((await signup.page.locator("#city").inputValue()) === "Corbin", "city defaults to Corbin");
  check((await signup.page.locator("#state").inputValue()) === "KY", "state defaults to KY");
  check((await signup.page.locator("#dob").getAttribute("type")) === "text" && (await signup.page.locator("#dob").getAttribute("inputmode")) === "numeric" && (await signup.page.locator("#dob").getAttribute("autocomplete")) === "bday", "the client's birth date uses a number keypad");
  check((await signup.page.locator("label[for='dob']").innerText()).includes("Birth date (MM/DD/YYYY)"), "the birth date label shows the format");
  check((await signup.page.locator("#dob").getAttribute("placeholder")) === "MM/DD/YYYY", "date placeholder");
  const phoneField = signup.page.locator("#phone");
  check((await phoneField.getAttribute("type")) === "tel" && (await phoneField.getAttribute("inputmode")) === "tel" && (await phoneField.getAttribute("autocomplete")) === "tel", "the phone field uses the phone keyboard");
  check((await signup.page.locator("#step-status").innerText()) === "Step 1 of 6: About you", "step 1 is showing");
  check(await signup.page.locator(".step[data-step='2']").isHidden(), "later steps stay hidden");
  const boxNames = await signup.page.locator("#benefits-group input[type='checkbox']").evaluateAll((els) => els.map((el) => el.getAttribute("name")));
  check(boxNames.every((name) => !name), "benefit checkboxes have no name");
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
  check((await signup.page.locator("body").innerText()).includes("Only pantry volunteers see your answers. You can skip any question that is not marked required."), "step 1 says who sees the answers");
  await noOverflow(signup.page, "signup 375");
  await fontAndTargets(signup.page, "signup");
  await axe(signup.page, "signup");
  check(signup.pageErrors.length === 0, "sign-up step 1 has no console errors");
  await signup.page.screenshot({ path: path.join(artifacts, "signup_step1_375.png"), fullPage: true });

  await signup.page.locator("#dob").click();
  await signup.page.locator("#dob").press("4");
  check((await signup.page.locator("#dob").inputValue()) === "04/", "typing 4 in the month becomes 04/");
  await signup.page.locator("#phone").click();
  await signup.page.locator("#phone").pressSequentially("6065284738");
  check((await signup.page.locator("#phone").inputValue()) === "(606) 528-4738", "typing a phone number adds the parentheses and dash");
  await signup.page.locator("#phone").fill("+1 606-528-4738");
  check((await signup.page.locator("#phone").inputValue()) === "(606) 528-4738", "pasting a phone number with a leading 1 is formatted");
  await signup.page.locator("#dob").fill("");
  await signup.page.locator("#phone").click();
  await signup.page.setViewportSize({ width: 390, height: 844 });
  await signup.page.locator("#signup-panel").screenshot({ path: path.join(artifacts, "signup_panel_390.png") });
  await signup.page.locator("#phone").scrollIntoViewIfNeeded();
  await signup.page.screenshot({ path: path.join(artifacts, "signup_phone_390.png"), fullPage: false });
  await signup.page.locator("#phone").press("Backspace");
  check((await signup.page.locator("#phone").inputValue()) === "(606) 528-473", "backspace removes one phone digit");
  await signup.page.locator("#phone").fill("555");
  await signup.page.locator("#first_name").click();
  check((await signup.page.locator("#phone-error").innerText()).includes("Please enter a 10-digit phone number."), "a short phone number is explained");
  check((await signup.page.locator("#phone").getAttribute("aria-invalid")) === "true", "a short phone number is marked invalid");
  await signup.page.locator("#lang-es").click();
  await signup.page.locator("#phone").focus();
  await signup.page.locator("#first_name").click();
  check((await signup.page.locator("#phone-error").innerText()).includes("Escriba un número de teléfono de 10 dígitos."), "the phone error switches to Spanish");
  await signup.page.locator("#lang-en").click();
  await signup.page.locator("#phone").fill("");
  await signup.page.locator("#first_name").click();
  await signup.page.setViewportSize({ width: 375, height: 812 });
  await signup.page.locator("#first_name").fill("");
  await signup.page.locator("#last_name").fill("");
  await signup.page.locator("#dob").fill("19/66/2044");
  await signup.page.locator("#first_name").click();
  check((await signup.page.locator("#dob-error").innerText()).includes("Please check the month. It should be 01 to 12."), "a bad month is explained on blur");
  check((await signup.page.locator("#dob").getAttribute("aria-invalid")) === "true", "a bad birth date is marked invalid");
  check(String(await signup.page.locator("#dob").getAttribute("aria-describedby")).includes("dob-error"), "the birth date error is tied to the field");
  await signup.page.setViewportSize({ width: 390, height: 844 });
  await signup.page.locator("#dob").scrollIntoViewIfNeeded();
  await signup.page.screenshot({ path: path.join(artifacts, "signup_dob_error_390.png"), fullPage: false });
  await signup.page.locator("#lang-es").click();
  await signup.page.locator("#dob").focus();
  await signup.page.locator("#first_name").click();
  check((await signup.page.locator("#dob-error").innerText()).includes("Revise el mes. Debe ser del 01 al 12."), "the birth date error switches to Spanish");
  await signup.page.locator("#lang-en").click();
  await signup.page.locator("#dob").focus();
  await signup.page.locator("#first_name").click();
  await signup.page.setViewportSize({ width: 375, height: 812 });
  await signup.page.locator("#step-next").click();
  await signup.page.locator("#first_name-error").waitFor();
  check((await signup.page.locator("#first_name").getAttribute("aria-invalid")) === "true", "invalid first name is marked");
  check((await signup.page.locator("#first_name").getAttribute("aria-describedby")) === "first_name-error", "first name error is tied to the field");
  check((await signup.page.locator("#first_name-error").innerText()).includes("Please enter your first name."), "first name message");
  check((await signup.page.locator("#dob-error").innerText()).includes("Please check the month. It should be 01 to 12."), "date message");
  check((await signup.page.locator("#step-status").innerText()).includes("Step 1"), "an unfinished birth date blocks Next");
  check(signup.traffic.posts.length === 0, "invalid form does not submit");
  await axe(signup.page, "signup validation");
  await signup.page.screenshot({ path: path.join(artifacts, "signup_validation_375.png"), fullPage: true });

  await signup.page.locator("#first_name").fill("Example");
  await signup.page.locator("#last_name").fill("Test");
  await signup.page.locator("#dob").fill("01/31/1990");
  await signup.page.locator("#ethnicity-group input[value='Prefer not to answer']").check();
  await signup.page.locator("#step-next").click();
  await signup.page.locator("#zip").fill("12");
  await signup.page.locator("#street").fill("");
  await signup.page.locator("#step-next").click();
  check((await signup.page.locator("#zip-error").innerText()).includes("5-digit"), "ZIP message");
  await signup.page.locator("#street").fill("1 Example St");
  await signup.page.locator("#zip").fill("40701");
  await signup.page.locator("#step-next").click();
  await signup.page.locator("#household_size").waitFor({ state: "visible" });
  await signup.page.locator("#household_size").fill("2");
  await signup.page.locator("#add-member").click();
  await signup.page.locator("#add-member").click();
  await signup.page.locator("#member1_first").fill("Example");
  await signup.page.locator("#member1_last").fill("Test");
  await signup.page.locator("#member1_dob").fill("04/31/2000");
  await signup.page.locator("#member1_first").click();
  check((await signup.page.locator("#member1_dob-error").innerText()).includes("That day isn't in that month."), "a household birth date explains a bad day");
  check((await signup.page.locator("#member1_dob").getAttribute("aria-invalid")) === "true", "a household birth date is marked invalid");
  await signup.page.locator("#step-next").click();
  check((await signup.page.locator("#step-status").innerText()).includes("Your household"), "a bad household birth date blocks Next");
  await signup.page.locator("#member1_dob").fill("");
  await signup.page.locator("#member1_first").click();
  await signup.page.locator("#member2_first").fill("Example");
  await signup.page.locator("#member2_last").fill("Two");
  check((await signup.page.locator("#member-list .member").count()) === 2, "two household people were added");
  await signup.page.screenshot({ path: path.join(artifacts, "signup_members_375.png"), fullPage: true });
  await signup.page.locator(".member-remove").first().click();
  check((await signup.page.locator("#member1_last").inputValue()) === "Two", "removing a person renumbers the rest");
  await signup.page.locator(".member-remove").click();
  for (let n = 0; n < 10; n++) await signup.page.locator("#add-member").click();
  const memberNames = await signup.page.locator("#member-list [data-key]").evaluateAll((els) => els.map((el) => el.getAttribute("name")));
  const expectedMembers = [];
  for (let n = 1; n <= 10; n++) ["first", "last", "dob", "relationship", "gender", "ethnicity"].forEach((key) => expectedMembers.push(`member${n}_${key}`));
  check(JSON.stringify(memberNames) === JSON.stringify(expectedMembers), "ten people use member1 through member10");
  check(await signup.page.locator("#add-member").isDisabled(), "the form stops at 10 people");
  for (let n = 0; n < 10; n++) await signup.page.locator(".member-remove").first().click();
  await signup.page.locator("#step-next").click();
  check((await signup.page.locator(".statement").innerText()).includes("I certify that my monthly gross household income"), "step 4 shows the Kentucky statement");
  await signup.page.screenshot({ path: path.join(artifacts, "signup_statement_375.png"), fullPage: true });
  await signup.page.locator("#benefits-group input[value='Prefer not to say']").check();
  await signup.page.locator("#benefits-group input[value='WIC']").check();
  const preferCleared = await signup.page.locator("#benefits-group input[value='Prefer not to say']").isChecked();
  check(preferCleared === false, "another benefit clears Prefer not to say");
  await signup.page.locator("#benefits-group input[value='Food stamps']").check();
  await signup.page.locator("#step-next").click();
  check((await signup.page.locator("#step-next").innerText()) === "Skip this step", "an empty food step can be skipped");
  await signup.page.locator("#step-next").click();
  check((await signup.page.locator("#privacy-note").innerText()).includes("We never sell them."), "the short privacy note sits with the sign-up button");
  check((await signup.page.locator(".privacy-full").innerText()).includes("Only pantry volunteers see your answers."), "the last step lists who sees the answers");
  await axe(signup.page, "signup last step");
  await signup.page.screenshot({ path: path.join(artifacts, "signup_privacy_375.png"), fullPage: true });
  await signup.page.locator("#step-back").click();
  await signup.page.locator("#step-back").click();
  await axe(signup.page, "signup income step");
  await signup.page.close();

  const configJs = await readFile(path.join(root, "js/config.js"), "utf8");
  check(configJs.includes("https://script.google.com/macros/s/AKfycbyXdVrgvfl1haU17w8I2jUh9Uw6aOzsRZAscHDC7a0oiChp2hvr7-SaiE5QuDtG2Ix1eg/exec"), "feed URL lives in one config file");
  check(recipesJs.includes("PANTRY_API"), "recipes use the shared feed address");
  check(!/headers\s*:/.test(recipesJs), "recipe fetch sets no custom headers");
  const recipeHtml = await readFile(path.join(root, "recipe/index.html"), "utf8");
  check(!recipeHtml.includes('content="noindex, nofollow"') && recipeHtml.includes('href="https://fbccorbinpantry.org/recipe"'), "a recipe page can be indexed and names its canonical page");
  check(recipesHtml.includes('id="recipe-list" class="recipe-grid is-loading"'), "the recipe list reserves space while it loads");

  const emptyRecipes = await open("/recipes", "recipes-empty");
  await emptyRecipes.page.locator("#recipes-status").getByText("Recipes coming soon").waitFor();
  check((await emptyRecipes.page.locator(".recipe-card").count()) === 0, "empty feed shows no cards");
  check(await emptyRecipes.page.locator("#recipe-list").evaluate((el) => !el.classList.contains("is-loading")), "an empty recipe list drops the loading space");
  await axe(emptyRecipes.page, "recipes empty");
  await emptyRecipes.page.close();

  const errorRecipes = await open("/recipes", "recipes-error");
  await errorRecipes.page.getByRole("button", { name: "Try again" }).waitFor();
  const recipeErrorText = await errorRecipes.page.locator("body").innerText();
  check(recipeErrorText.includes("We couldn't load recipes right now."), "recipe error is friendly");
  check(!recipeErrorText.includes("unavailable"), "raw recipe error is hidden");
  await axe(errorRecipes.page, "recipes error");
  await errorRecipes.page.close();

  const recipes = await open("/recipes", "recipes-example");
  await recipes.page.getByRole("heading", { name: "Example Bean Soup" }).waitFor();
  check((await recipes.page.locator(".recipe-card").getAttribute("href")) === "/recipe?r=example-bean-soup", "card links to the recipe");
  check((await recipes.page.locator("body").innerText()).includes("Adapted from Example Recipe Site"), "card credits the example source as text");
  check((await recipes.page.locator(".recipe-card a").count()) === 0, "card has no nested link");
  const picked = await recipes.page.evaluate(() => {
    const pick = window.PantryRecipes.pickIcon;
    return {
      oxtail: pick({ title: "Oxtail Soup" }),
      beans: pick({ title: "Slow Cooker White Beans" }),
      greens: pick({ title: "Collard Greens", summary: "With pork neck bones" }),
      override: pick({ title: "Slow Cooker White Beans", icon: "chicken" }),
      fallback: pick({ title: "Example Mystery Dish" }),
      summary: pick({ title: "Example Skillet", summary: "A tuna supper" }),
      ingredients: pick({ title: "Example Skillet", ingredients: ["1 pound chicken thighs"] })
    };
  });
  check(picked.oxtail === "cow" && picked.beans === "beans" && picked.greens === "greens", "recipe icons follow the title keywords");
  check(picked.override === "chicken", "an Icon name wins over the title");
  check(picked.fallback === "pot", "an unknown recipe uses the pot icon");
  check(picked.summary === "fish" && picked.ingredients === "chicken", "cards use the summary and the recipe page can use ingredients");
  check((await recipes.page.locator(".recipe-tile").getAttribute("data-icon")) === "beans", "the example bean card uses the bean icon");
  check((await recipes.page.locator(".recipe-tile").innerText()).trim() === "", "the icon tile has no letter");
  check((await recipes.page.locator(".recipe-tile svg").getAttribute("aria-hidden")) === "true", "the recipe icon is decorative");
  check(await recipes.page.locator("#recipe-filter").isHidden(), "one recipe group hides the filter");
  const groups = await recipes.page.evaluate(() => {
    const category = window.PantryRecipes.category;
    return {
      beef: category({ title: "Example Oxtail Soup" }),
      poultry: category({ title: "Example Turkey Chili" }),
      chicken: category({ title: "Example Baked Chicken", icon: "chicken" }),
      pork: category({ title: "Example Ham" }),
      fish: category({ title: "Example Cod" }),
      shrimp: category({ title: "Example Garlic Shrimp" }),
      vegetable: category({ title: "Example Pinto Beans with Ham Hocks" }),
      greens: category({ title: "Example Collard Greens", summary: "With pork" }),
      dessert: category({ title: "Example Chocolate Frosting" }),
      cookie: category({ title: "Example Buttercream Cookies" }),
      potPie: category({ title: "Example Pot Pie" }),
      chickenPie: category({ title: "Example Chicken Pot Pie" }),
      shepherd: category({ title: "Example Shepherd's Pie" }),
      other: category({ title: "Example Mystery Dish" }),
      forced: category({ title: "Example White Beans", icon: "chicken" })
    };
  });
  check(groups.beef === "beef" && groups.poultry === "poultry" && groups.chicken === "poultry" && groups.pork === "pork" && groups.fish === "fish" && groups.shrimp === "fish", "icons map to beef, poultry, pork, and fish");
  check(groups.vegetable === "vegetable" && groups.greens === "vegetable" && groups.dessert === "dessert" && groups.cookie === "dessert" && groups.other === "other" && groups.forced === "poultry", "beans stay vegetables, sweets are dessert, and an icon override changes the group");
  check(groups.potPie === "poultry" && groups.chickenPie === "poultry" && groups.shepherd === "beef", "savory pies stay with poultry or beef");
  await recipes.page.setViewportSize({ width: 1280, height: 800 });
  const columns = await recipes.page.locator(".recipe-grid").evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").filter(Boolean).length);
  check(columns >= 2, "recipe cards use more than one column on a wide screen");
  await recipes.page.setViewportSize({ width: 375, height: 812 });
  await noOverflow(recipes.page, "recipes 375");
  await fontAndTargets(recipes.page, "recipes");
  await axe(recipes.page, "recipes");
  await recipes.page.setViewportSize({ width: 390, height: 844 });
  await recipes.page.screenshot({ path: path.join(artifacts, "recipes_390.png"), fullPage: false });
  const recipeCard = await recipes.page.locator(".recipe-card").first().evaluate((el) => getComputedStyle(el).borderTopColor);
  const recipePanel = await recipes.page.locator("main").evaluate((el) => getComputedStyle(el).backgroundColor);
  check(recipeCard === "rgb(95, 107, 106)" && recipePanel === "rgb(231, 246, 244)", "recipe cards use the same line and wash as the calendar");
  await recipes.page.setViewportSize({ width: 375, height: 812 });
  await recipes.page.screenshot({ path: path.join(artifacts, "recipes_list_375.png"), fullPage: true });
  check(recipes.traffic.blocked.length === 0, "recipe list mock stayed local");
  await recipes.page.close();

  const imageRecipes = await open("/recipes", "recipes-image");
  await imageRecipes.page.locator(".recipe-card img").waitFor();
  const imageSrc = await imageRecipes.page.locator(".recipe-card img").getAttribute("src");
  check(imageSrc && imageSrc.startsWith("data:image/gif;base64,"), "card image comes from the example thumbnail");
  check(await imageRecipes.page.locator(".recipe-tile").isHidden(), "a photo replaces the icon");
  await imageRecipes.page.close();

  const filtered = await open("/recipes#beef", "recipes-filter");
  await filtered.page.getByRole("heading", { name: "Example Oxtail Soup" }).waitFor();
  await filtered.page.locator("#recipe-filter button[data-category='beef']").waitFor();
  const filterLabels = await filtered.page.locator("#recipe-filter button").evaluateAll((els) => els.map((el) => el.textContent.trim()));
  check(filterLabels.indexOf("All") === 0 && filterLabels.includes("Beef") && filterLabels.includes("Poultry") && filterLabels.includes("Vegetable") && filterLabels.includes("Dessert") && filterLabels.includes("Other") && !filterLabels.includes("Pork") && !filterLabels.includes("Fish"), "empty recipe groups are hidden");
  check((await filtered.page.locator("#recipe-filter button[data-category='beef']").getAttribute("aria-pressed")) === "true", "the beef group is restored from the link");
  const beefTitles = await filtered.page.locator(".recipe-card:not([hidden]) h2").allTextContents();
  check(beefTitles.length === 1 && beefTitles[0] === "Example Oxtail Soup", "the hash shows only the beef example");
  check((await filtered.page.locator("#recipe-count").innerText()) === "1 recipe", "the recipe count is announced");
  check(await filtered.page.locator("#recipe-empty").isHidden(), "a group with recipes has no empty line");
  await filtered.page.locator("#recipe-filter button[data-category='all']").click();
  check((await filtered.page.locator(".recipe-card:not([hidden])").count()) === 6, "All shows every example recipe");
  await filtered.page.locator("#recipe-filter button[data-category='dessert']").click();
  const dessertTitles = await filtered.page.locator(".recipe-card:not([hidden]) h2").allTextContents();
  check(dessertTitles.length === 1 && dessertTitles[0] === "Example Chocolate Frosting", "Dessert shows the frosting example");
  await filtered.page.setViewportSize({ width: 1280, height: 800 });
  const dessertSpace = await filtered.page.locator("#recipe-list").evaluate((el) => ({
    loading: el.classList.contains("is-loading"),
    minHeight: getComputedStyle(el).minHeight
  }));
  check(!dessertSpace.loading && dessertSpace.minHeight === "0px", "a short recipe group does not keep a full-screen gap");
  await filtered.page.setViewportSize({ width: 375, height: 812 });
  check((await filtered.page.evaluate(() => location.hash)) === "#dessert", "Dessert keeps its place in the link");
  check((await filtered.page.locator(".recipe-card[data-category='poultry']:not([hidden])").count()) === 0, "chicken pot pie stays out of Dessert");
  await filtered.page.locator("#recipe-filter button[data-category='all']").click();
  check((await filtered.page.evaluate(() => location.hash)) === "", "All clears the group from the link");
  await filtered.page.setViewportSize({ width: 320, height: 700 });
  const filterButtons = await filtered.page.locator("#recipe-filter button").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
  check(filterButtons.every((height) => height >= 44), "recipe group buttons are at least 44 pixels");
  await noOverflow(filtered.page, "recipes filter 320");
  await filtered.page.setViewportSize({ width: 375, height: 812 });
  await axe(filtered.page, "recipes filter");
  await filtered.page.close();

  const recipePage = await open("/recipe?r=example-bean-soup", "recipes-example");
  await recipePage.page.getByRole("heading", { name: "Example Bean Soup", level: 1 }).waitFor();
  const recipeText = await recipePage.page.locator("body").innerText();
  check((await recipePage.page.locator(".recipe-mark").getAttribute("data-icon")) === "beans", "the recipe page uses the bean icon when there is no photo");
  check((await recipePage.page.locator(".recipe-mark svg").getAttribute("aria-hidden")) === "true", "the recipe page icon is decorative");
  check(recipeText.includes("Serves 4"), "recipe shows servings");
  check(recipeText.includes("Prep 10 min"), "recipe shows prep time");
  check(recipeText.includes("Soak 1 hour"), "recipe shows soak time");
  check(recipeText.includes("For the topping:"), "colon lines stay labels");
  check((await recipePage.page.locator(".ingredient-group").count()) === 1, "topping line is not a checkbox");
  check((await recipePage.page.getByRole("checkbox", { name: "1 can example beans" }).count()) === 1, "ingredient has a checkbox");
  await recipePage.page.getByRole("checkbox", { name: "1 can example beans" }).check();
  const struck = await recipePage.page.locator("label[for='ing-0']").evaluate((el) => getComputedStyle(el).textDecorationLine);
  check(String(struck).includes("line-through"), "checked ingredients are crossed off");
  const savedChecks = await recipePage.page.evaluate(() => sessionStorage.getItem("pantryRecipes:checks:example-bean-soup"));
  check(savedChecks && savedChecks.includes("0"), "checkbox state is stored for this example");
  const sourceHref = await recipePage.page.getByRole("link", { name: /Example Recipe Site/ }).getAttribute("href");
  check(sourceHref === "https://www.example.com/example-bean-soup", "source link is the example https URL");
  const blockedScript = await recipePage.page.evaluate(() => window.PantryRecipes.safeHttpUrl("javascript:alert(1)"));
  check(blockedScript === "", "script source URLs are dropped");
  const sheetSize = await recipePage.page.locator(".recipe-sheet").evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  check(sheetSize >= 20, `recipe page text is ${sheetSize}px`);
  await recipePage.page.setViewportSize({ width: 320, height: 700 });
  await noOverflow(recipePage.page, "recipe 320");
  await recipePage.page.setViewportSize({ width: 375, height: 812 });
  await fontAndTargets(recipePage.page, "recipe");
  await axe(recipePage.page, "recipe");
  await recipePage.page.screenshot({ path: path.join(artifacts, "recipe_example_375.png"), fullPage: true });
  await recipePage.page.close();

  const missingRecipe = await open("/recipe?r=example-missing", "recipes-missing");
  await missingRecipe.page.getByText("We couldn't find that recipe.").waitFor();
  check((await missingRecipe.page.locator("body").innerText()).includes("← All recipes"), "missing recipe links back");
  await axe(missingRecipe.page, "recipe missing");
  await missingRecipe.page.close();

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
  await success.page.getByRole("heading", { name: "You're signed up" }).waitFor();
  const successText = await success.page.locator("body").innerText();
  check(successText.includes("Thank you."), "confirmation thanks the person");
  check(successText.includes("At the pantry now?") && successText.includes("Wait for your number.") && successText.includes("give you your ticket."), "confirmation covers people already at the pantry");
  check(successText.includes("Signed up from home?") && successText.includes("Come during open hours.") && successText.includes("finish your sign-up and give you your ticket."), "confirmation covers people signing up from home");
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
  check(params.get("form_version") === "2", "form version 2 was sent");
  check(params.get("form_lang") === "en", "form language was sent");
  check(params.get("first_name") === "Example", "example first name was sent");
  check(params.get("last_name") === "Test", "example last name was sent");
  check(params.get("dob") === "01/31/1990", "example date was sent");
  check(params.get("language") === "English", "language was sent");
  check(params.get("phone") === "(606) 555-0100", "example phone was sent");
  check(params.get("phone_type") === "Cell", "phone type defaults to Cell");
  check(params.get("email") === "example@example.com", "example email was sent");
  check(params.get("county") === "Whitley", "county defaults to Whitley");
  check(params.get("ethnicity") === "Prefer not to answer", "example ethnicity was sent");
  check(params.get("address_verified") === "unchecked", "a failed address check does not block sign-up");
  check(params.get("zip4") === "", "ZIP+4 stays empty when no suggestion is used");
  check(params.get("street") === "1 Example St", "example street was sent");
  check(params.get("city") === "Corbin", "example city was sent");
  check(params.get("state") === "KY", "state was sent");
  check(params.get("zip") === "40701", "example ZIP was sent");
  check(params.get("household_size") === "2", "household size was sent");
  check(params.get("website") === "", "empty honeypot was sent");
  check(params.get("benefits") === "", "an empty checkbox group is one empty value");
  check([...params.keys()].filter((key) => key.startsWith("member")).length === 0, "empty household people are left out");
  check(success.traffic.blocked.length === 0, "success path did not leave the mock");
  await axe(success.page, "signup confirmation");
  await success.page.setViewportSize({ width: 390, height: 844 });
  await success.page.screenshot({ path: path.join(artifacts, "signup_confirmation_390.png"), fullPage: true });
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
  check((await errorPage.page.locator("#first_name").inputValue()) === "Example", "form keeps the example first name");
  check((await errorPage.page.locator("#last_name").inputValue()) === "Test", "form keeps the example last name");
  check((await errorPage.page.locator("#street").inputValue()) === "1 Example St", "form keeps the example street");
  check(await errorPage.page.locator("#submit-button").isEnabled(), "button works again after an error");
  await axe(errorPage.page, "signup server error");
  await errorPage.page.screenshot({ path: path.join(artifacts, "signup_server_error_375.png"), fullPage: true });
  await errorPage.page.close();

  const fieldError = await open("/signup", "error-field");
  await fillExample(fieldError.page, { dob: "", language: "" });
  await fieldError.page.locator("#submit-button").click();
  await fieldError.page.locator("#zip-error").waitFor();
  check((await fieldError.page.locator("#zip-error").innerText()).includes("Please check this answer."), "a server field error is shown on that question");
  check((await fieldError.page.locator("#step-status").innerText()).includes("Where you live"), "a server field error jumps to that step");
  await fieldError.page.close();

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

  const spanish = await open("/signup?lang=es", "block");
  await spanish.page.locator("#step-status").getByText("Paso 1 de 6").waitFor();
  check((await spanish.page.locator("#lang-es").getAttribute("aria-pressed")) === "true", "Spanish starts when the link asks for it");
  check((await spanish.page.locator("html").getAttribute("lang")) === "es", "the page language is Spanish");
  check((await spanish.page.locator("#dob-hint").innerText()) === "MM/DD/AAAA", "Spanish birth dates still use month then day");
  await spanish.page.locator("#first_name").fill("Example");
  await spanish.page.locator("#lang-en").click();
  await spanish.page.locator("#lang-es").click();
  check((await spanish.page.locator("#first_name").inputValue()) === "Example", "switching language keeps what was typed");
  const sameChoices = await spanish.page.evaluate(() => {
    function choiceValues() {
      return [...document.querySelectorAll("#signup-form select option, #signup-form input[type='radio'], #signup-form input[type='checkbox'][data-group]")].map((el) => el.value).join("|");
    }
    const inSpanish = choiceValues();
    document.getElementById("lang-en").click();
    const inEnglish = choiceValues();
    document.getElementById("lang-es").click();
    return inSpanish === inEnglish && inSpanish.includes("Tree nut allergy") && inSpanish.includes("KY");
  });
  check(sameChoices, "choice values stay English in both languages");
  await spanish.page.setViewportSize({ width: 390, height: 844 });
  await axe(spanish.page, "signup spanish");
  await spanish.page.screenshot({ path: path.join(artifacts, "signup_step1_es_390.png"), fullPage: false });
  await spanish.page.locator("#last_name").fill("Test");
  await spanish.page.locator("#ethnicity-group input[value='Prefer not to answer']").check();
  await spanish.page.locator("#step-next").click();
  await spanish.page.locator("#street").fill("1 Example St");
  await spanish.page.locator("#zip").fill("40701");
  await spanish.page.locator("#step-next").click();
  await spanish.page.locator("#household_size").waitFor({ state: "visible" });
  await spanish.page.locator("#household_size").fill("1");
  await spanish.page.locator("#step-next").click();
  await spanish.page.locator("#step-next").click();
  await spanish.page.locator("#dietary-group").waitFor();
  check((await spanish.page.locator("#dietary-group input[value='Tree nut allergy'] + span").innerText()).includes("nueces"), "food choices are shown in Spanish");
  check((await spanish.page.locator("#dietary-group input[value='Tree nut allergy']").inputValue()) === "Tree nut allergy", "the food choice value stays English");
  await axe(spanish.page, "signup spanish food");
  await spanish.page.locator("#food-needs").count().catch(() => 0);
  await spanish.page.locator("#dietary-group").scrollIntoViewIfNeeded();
  await spanish.page.screenshot({ path: path.join(artifacts, "signup_food_es_390.png"), fullPage: false });
  await spanish.page.evaluate(() => localStorage.removeItem("signupLang"));
  await spanish.page.close();

  async function reachAddress(page) {
    await page.locator("#first_name").fill("Example");
    await page.locator("#last_name").fill("Test");
    await page.locator("#ethnicity-group input[value='Prefer not to answer']").check();
    await page.locator("#step-next").click();
    await page.locator("#street").waitFor({ state: "visible" });
    await page.locator("#street").fill("1 Example St");
    await page.locator("#city").fill("Corbin");
    await page.locator("#state").selectOption("KY");
    await page.locator("#zip").fill("40701");
  }

  const addressMatch = await open("/signup", "address-match");
  await reachAddress(addressMatch.page);
  await addressMatch.page.locator("#step-next").click();
  await addressMatch.page.locator("#address-check").waitFor();
  const foundText = await addressMatch.page.locator("#address-check").innerText();
  check(foundText.includes("We found this address:"), "a different address is offered");
  check(foundText.includes("1 Example Street"), "the suggestion shows the street");
  check(foundText.includes("Corbin, KY 40701-1234"), "the suggestion shows ZIP+4");
  check(!foundText.includes("1 EXAMPLE STREET") && !foundText.includes("CORBIN"), "the suggestion is not shown in all capitals");
  check(!foundText.includes("Whitley") && !/out of area|in_area/i.test(foundText), "the address card does not mention county or area");
  await addressMatch.page.setViewportSize({ width: 390, height: 844 });
  await addressMatch.page.locator("#address-check").scrollIntoViewIfNeeded();
  await axe(addressMatch.page, "address suggestion");
  await addressMatch.page.screenshot({ path: path.join(artifacts, "signup_address_390.png"), fullPage: false });
  await addressMatch.page.locator("#lang-es").click();
  check((await addressMatch.page.locator("#address-check-lead").innerText()).includes("Encontramos esta dirección:"), "the address card switches to Spanish");
  await addressMatch.page.locator("#address-check").scrollIntoViewIfNeeded();
  await addressMatch.page.screenshot({ path: path.join(artifacts, "signup_address_es_390.png"), fullPage: false });
  await addressMatch.page.locator("#lang-en").click();
  await addressMatch.page.locator("#address-primary").click();
  await addressMatch.page.locator("#household_size").waitFor({ state: "visible" });
  check((await addressMatch.page.locator("#street").inputValue()) === "1 Example Street", "Use this address fills the street");
  check((await addressMatch.page.locator("#zip").inputValue()) === "40701-1234", "Use this address fills ZIP+4");
  check((await addressMatch.page.locator("#address_verified").inputValue()) === "usps", "using the suggestion marks the address as checked");
  check((await addressMatch.page.locator("#zip4").inputValue()) === "1234", "ZIP+4 is stored when the suggestion is used");
  await addressMatch.page.evaluate(() => localStorage.removeItem("signupLang"));
  await addressMatch.page.close();

  const addressKeep = await open("/signup", "address-match");
  await reachAddress(addressKeep.page);
  await addressKeep.page.locator("#step-next").click();
  await addressKeep.page.locator("#address-secondary").click();
  await addressKeep.page.locator("#household_size").waitFor({ state: "visible" });
  check((await addressKeep.page.locator("#street").inputValue()) === "1 Example St", "Keep what I typed leaves the street");
  check((await addressKeep.page.locator("#zip").inputValue()) === "40701", "Keep what I typed leaves the ZIP");
  check((await addressKeep.page.locator("#address_verified").inputValue()) === "kept", "keeping the typed address is recorded");
  check((await addressKeep.page.locator("#zip4").inputValue()) === "", "keeping the typed address does not add ZIP+4");
  await addressKeep.page.close();

  const addressMiss = await open("/signup", "address-miss");
  await reachAddress(addressMiss.page);
  await addressMiss.page.locator("#step-next").click();
  await addressMiss.page.locator("#address-check").waitFor();
  const missText = await addressMiss.page.locator("#address-check").innerText();
  check(missText.includes("We couldn't find that address. That's OK, you can keep going. A volunteer will check it with you."), "a missing address can still continue");
  check(!missText.includes("Whitley"), "a missing address does not mention the county");
  await addressMiss.page.locator("#address-primary").click();
  await addressMiss.page.locator("#household_size").waitFor({ state: "visible" });
  check((await addressMiss.page.locator("#address_verified").inputValue()) === "not_found", "continuing past a missing address is recorded");
  await addressMiss.page.close();

  const addressSame = await open("/signup", "address-same");
  await reachAddress(addressSame.page);
  await addressSame.page.locator("#step-next").click();
  await addressSame.page.locator("#household_size").waitFor({ state: "visible" });
  check(await addressSame.page.locator("#address-check").isHidden(), "the same address does not open a card");
  check((await addressSame.page.locator("#street").inputValue()) === "1 Example St", "a capitalized match leaves what was typed");
  check((await addressSame.page.locator("#address_verified").inputValue()) === "usps", "a matching address is marked checked");
  check((await addressSame.page.locator("#zip4").inputValue()) === "1234", "ZIP+4 is saved when the address already matches");
  await addressSame.page.close();

  const addressUnit = await open("/signup", "address-unit");
  await reachAddress(addressUnit.page);
  await addressUnit.page.locator("#step-next").click();
  await addressUnit.page.locator("#address-check-unit").waitFor();
  const unitText = await addressUnit.page.locator("#address-check").innerText();
  check(unitText.includes("401 N Laurel Ave"), "a unit prompt still shows the address in title case");
  check(unitText.includes("Do you have an apartment or unit number? Add it above."), "a missing apartment is mentioned on the card");
  check(!unitText.includes("401 N LAUREL"), "the unit card is not in all capitals");
  await addressUnit.page.setViewportSize({ width: 390, height: 844 });
  await addressUnit.page.locator("#address-check").scrollIntoViewIfNeeded();
  await addressUnit.page.screenshot({ path: path.join(artifacts, "signup_address_unit_390.png"), fullPage: false });
  await addressUnit.page.locator("#apt").fill("2");
  await addressUnit.page.locator("#address-primary").click();
  await addressUnit.page.locator("#household_size").waitFor({ state: "visible" });
  check((await addressUnit.page.locator("#street").inputValue()) === "401 N Laurel Ave", "using the address keeps title case");
  check((await addressUnit.page.locator("#apt").inputValue()) === "2", "an apartment added above is kept");
  check((await addressUnit.page.locator("#address_verified").inputValue()) === "usps", "a unit prompt still lets the person continue");
  await addressUnit.page.close();

  const addressSkipped = await open("/signup", "address-skipped");
  await reachAddress(addressSkipped.page);
  await addressSkipped.page.locator("#step-next").click();
  await addressSkipped.page.locator("#household_size").waitFor({ state: "visible" });
  check(await addressSkipped.page.locator("#address-check").isHidden(), "a skipped address check shows nothing");
  check((await addressSkipped.page.locator("#address_verified").inputValue()) === "unchecked", "a skipped address check stays unchecked");
  await addressSkipped.page.close();

  const addressUspsError = await open("/signup", "address-usps-error");
  await reachAddress(addressUspsError.page);
  await addressUspsError.page.locator("#step-next").click();
  await addressUspsError.page.locator("#household_size").waitFor({ state: "visible" });
  check(await addressUspsError.page.locator("#address-check").isHidden(), "an address service error shows nothing");
  check((await addressUspsError.page.locator("#address_verified").inputValue()) === "unchecked", "an address service error stays unchecked");
  await addressUspsError.page.close();

  const addressBad = await open("/signup", "address-bad");
  await reachAddress(addressBad.page);
  await addressBad.page.locator("#step-next").click();
  await addressBad.page.locator("#household_size").waitFor({ state: "visible" });
  check((await addressBad.page.locator("#address_verified").inputValue()) === "unchecked", "a failed address check continues");
  await addressBad.page.close();

  const addressJunk = await open("/signup", "address-junk");
  await reachAddress(addressJunk.page);
  await addressJunk.page.locator("#step-next").click();
  await addressJunk.page.locator("#household_size").waitFor({ state: "visible" });
  check((await addressJunk.page.locator("#address_verified").inputValue()) === "unchecked", "a non-JSON address check continues");
  await addressJunk.page.close();

  const addressSlow = await open("/signup", "address-slow");
  await reachAddress(addressSlow.page);
  await addressSlow.page.locator("#step-next").click();
  await addressSlow.page.locator("#household_size").waitFor({ state: "visible", timeout: 8000 });
  check((await addressSlow.page.locator("#address_verified").inputValue()) === "unchecked", "a slow address check continues");
  await addressSlow.page.close();

  const addressOff = await open("/signup", "address-match");
  await reachAddress(addressOff.page);
  await addressOff.page.evaluate(() => window.PantrySignup.setAddressCheck(false));
  await addressOff.page.locator("#step-next").click();
  await addressOff.page.locator("#household_size").waitFor({ state: "visible" });
  check(await addressOff.page.locator("#address-check").isHidden(), "the address check can be turned off");
  check((await addressOff.page.locator("#address_verified").inputValue()) === "unchecked", "a turned-off address check stays unchecked");
  await addressOff.page.close();

  const moreHelp = await open("/more-help", "block");
  await moreHelp.page.locator("#call-211").waitFor();
  const helpFacts = await moreHelp.page.evaluate(() => {
    const root = document.getElementById("more-help");
    const external = [...document.querySelectorAll("#more-help a[href^='http']")];
    return {
      count: root.getAttribute("data-entry-count"),
      cards: document.querySelectorAll(".help-card").length,
      text: root.innerText,
      badTarget: external.some((link) => link.target === "_blank"),
      missingRel: external.some((link) => !String(link.rel).includes("noopener")),
      tracking: external.some((link) => /utm_|fbclid|gclid/i.test(link.href)),
      tel: document.querySelectorAll("#more-help a[href^='tel:']").length
    };
  });
  const expectedHelp = await moreHelp.page.evaluate(() => window.MORE_HELP.sections.reduce((sum, section) => sum + section.entries.length, 0));
  check(helpFacts.count === String(expectedHelp) && helpFacts.cards === expectedHelp, `more help lists ${expectedHelp} groups`);
  await moreHelp.page.setViewportSize({ width: 390, height: 844 });
  await moreHelp.page.locator("[data-county='laurel']").click();
  const laurel = await moreHelp.page.evaluate(() => {
    const cards = [...document.querySelectorAll(".help-card")];
    const visible = cards.filter((card) => !card.hidden).map((card) => card.querySelector("h3").textContent);
    return {
      showsLaurelOffice: visible.some((name) => name.includes("Laurel County Family Support")),
      hidesWilliamsburg: !visible.some((name) => name.includes("Williamsburg")),
      showsSnap: visible.some((name) => name.startsWith("SNAP"))
    };
  });
  check(laurel.showsLaurelOffice && laurel.hidesWilliamsburg && laurel.showsSnap, "Laurel shows statewide help plus Laurel offices");
  const laurelPets = await moreHelp.page.evaluate(() => {
    const visible = [...document.querySelectorAll("#pets .help-card")].filter((card) => !card.hidden).map((card) => card.querySelector("h3").textContent);
    return visible;
  });
  check(laurelPets.includes("Laurel County Animal Shelter") && laurelPets.includes("Low-cost spay and neuter for cats (Forgotten Felines)") && !laurelPets.includes("Knox-Whitley Animal Shelter"), "Laurel pets are the Laurel shelter and Forgotten Felines");
  await moreHelp.page.locator(".help-jump a[data-section='pets']").click();
  const afterJump = await moreHelp.page.evaluate(() => {
    const visible = [...document.querySelectorAll("#pets .help-card:not([hidden]) h3")].map((el) => el.textContent);
    const outside = [...document.querySelectorAll(".help-card:not([hidden])")].some((card) => {
      const tags = card.getAttribute("data-counties").split(/\s+/);
      return !tags.includes("all") && !tags.includes("laurel");
    });
    return {
      hash: location.hash,
      county: new URLSearchParams(location.search).get("county"),
      pressed: document.querySelector("[data-county='laurel']").getAttribute("aria-pressed"),
      visible: visible,
      outside: outside
    };
  });
  check(afterJump.hash === "#pets" && afterJump.county === "laurel" && afterJump.pressed === "true" && !afterJump.outside && afterJump.visible.includes("Laurel County Animal Shelter") && !afterJump.visible.includes("Knox County Animal Control"), "a topic jump keeps the Laurel filter");
  await moreHelp.page.locator(".help-jump a[data-section='legal']").click();
  check((await moreHelp.page.locator("#legal .section-empty").innerText()).includes("Nothing listed for this county."), "an empty topic says nothing is listed");
  check(await moreHelp.page.locator("#legal .help-card").first().isHidden(), "legal help for other counties stays hidden");
  await moreHelp.page.locator("#pets").scrollIntoViewIfNeeded();
  const laurelPetsBox = await moreHelp.page.locator("#pets").evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return { y: Math.max(0, rect.top + window.scrollY), height: rect.height };
  });
  await moreHelp.page.screenshot({
    path: path.join(artifacts, "more_help_pets_laurel_390.png"),
    fullPage: true,
    clip: { x: 0, y: laurelPetsBox.y, width: 390, height: laurelPetsBox.height }
  });
  const missingOffices = await moreHelp.page.evaluate(() => {
    const cards = [...document.querySelectorAll(".help-card")].map((card) => ({
      name: card.querySelector("h3").textContent,
      counties: card.dataset.counties.split(/\s+/)
    }));
    const wanted = {
      whitley: ["Whitley County Family Support", "Whitley County Health Department", "Whitley County heating", "Housing Authority of Williamsburg", "Senior Citizens of Whitley", "Whitley County Extension"],
      knox: ["Knox County Family Support", "Knox County Health Department", "Knox County heating", "Housing Authority of Barbourville", "KCEOC Senior", "Knox County Extension"],
      laurel: ["Laurel County Family Support", "Laurel County Health Department", "Laurel County help with heating", "Housing Authority of London", "Laurel County senior", "Laurel County Extension"]
    };
    const missing = [];
    Object.entries(wanted).forEach(([county, names]) => {
      names.forEach((name) => {
        const found = cards.some((card) => (card.counties.includes("all") || card.counties.includes(county)) && card.name.includes(name));
        if (!found) missing.push(county + " " + name);
      });
    });
    return missing;
  });
  check(missingOffices.length === 0, missingOffices.length ? "missing county offices: " + missingOffices.join("; ") : "each county has the main local offices");
  await moreHelp.page.evaluate(() => window.scrollTo(0, 0));
  await moreHelp.page.screenshot({ path: path.join(artifacts, "more_help_laurel_390.png"), fullPage: false });
  await moreHelp.page.locator("[data-county='all']").click();
  const allVisible = await moreHelp.page.locator(".help-card:not([hidden])").count();
  check(allVisible === expectedHelp, "All shows every group");
  const allPets = await moreHelp.page.locator("#pets .help-card:not([hidden])").count();
  check(allPets === 5, "All shows every pet group");
  await moreHelp.page.locator("#pets").scrollIntoViewIfNeeded();
  const allPetsBox = await moreHelp.page.locator("#pets").evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return { y: Math.max(0, rect.top + window.scrollY), height: rect.height };
  });
  await moreHelp.page.screenshot({
    path: path.join(artifacts, "more_help_pets_all_390.png"),
    fullPage: true,
    clip: { x: 0, y: allPetsBox.y, width: 390, height: allPetsBox.height }
  });
  check(!/CSFP|Senior food box|godspantry/i.test(helpFacts.text), "the senior food box is not listed");
  check(helpFacts.text.includes("Phone numbers were checked in December 2026."), "the checked date is on the page");
  check(helpFacts.text.includes("Call 211") && helpFacts.tel > 0, "phone numbers are tap-to-call links");
  check(!helpFacts.badTarget && !helpFacts.missingRel && !helpFacts.tracking, "outside links stay in this tab without tracking");
  check(!(await moreHelp.page.locator("body").innerText()).includes("10:25 Closet") && !(await moreHelp.page.locator("body").innerText()).includes("First Church of God"), "the 10:25 Closet is not listed");
  await moreHelp.page.locator("#family").screenshot({ path: path.join(artifacts, "more_help_family_390.png") });
  await moreHelp.page.setViewportSize({ width: 1280, height: 800 });
  await moreHelp.page.locator("#family").scrollIntoViewIfNeeded();
  await moreHelp.page.locator("#family").screenshot({ path: path.join(artifacts, "more_help_family_1280.png") });
  await moreHelp.page.setViewportSize({ width: 390, height: 844 });
  await noOverflow(moreHelp.page, "more help 375");
  await fontAndTargets(moreHelp.page, "more help");
  await axe(moreHelp.page, "more help");
  check(moreHelp.pageErrors.length === 0, "more help has no console errors");
  await moreHelp.page.evaluate(() => window.scrollTo(0, 0));
  await moreHelp.page.screenshot({ path: path.join(artifacts, "more_help_390.png"), fullPage: false });
  await moreHelp.page.screenshot({ path: path.join(artifacts, "more_help_all_390.png"), fullPage: false });
  await moreHelp.page.locator("#food").screenshot({ path: path.join(artifacts, "more_help_food_390.png") });
  const dangerText = await moreHelp.page.locator(".help-danger").innerText();
  check(dangerText.includes("Call 911") && !dangerText.includes("911."), "the 911 line has no stray period");
  await moreHelp.page.locator(".help-danger").scrollIntoViewIfNeeded();
  await moreHelp.page.screenshot({ path: path.join(artifacts, "more_help_911_390.png"), fullPage: false });
  const foodBox = await moreHelp.page.locator("#food").evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return { y: Math.max(0, rect.top + window.scrollY), height: Math.min(rect.height, 1400) };
  });
  await moreHelp.page.screenshot({
    path: path.join(artifacts, "more_help_food_375.png"),
    fullPage: true,
    clip: { x: 0, y: foodBox.y, width: 375, height: foodBox.height }
  });
  await moreHelp.page.setViewportSize({ width: 320, height: 700 });
  await noOverflow(moreHelp.page, "more help 320");
  await moreHelp.page.close();

  const plain = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const plainPage = await plain.newPage();
  await plainPage.goto(base + "/more-help/", { waitUntil: "load" });
  const plainCount = await plainPage.locator(".help-card").count();
  check(plainCount === expectedHelp, "without JavaScript every group is on the page");
  await plain.close();

  const meatsClosed = await context.newPage();
  await meatsClosed.setViewportSize({ width: 390, height: 844 });
  await arm(meatsClosed, "meats-closed");
  await meatsClosed.goto(base + "/meats", { waitUntil: "load" });
  await meatsClosed.waitForTimeout(300);
  const closedText = await meatsClosed.locator("body").innerText();
  check(closedText.includes("The list goes up at 11:50 on open days."), "meats page stays quiet before the window");
  check(!closedText.includes("Example Oxtail"), "a closed window does not list meats");
  await meatsClosed.screenshot({ path: path.join(artifacts, "meats_closed_390.png"), fullPage: false });
  await meatsClosed.close();

  const meatsOpen = await context.newPage();
  await meatsOpen.setViewportSize({ width: 390, height: 844 });
  await arm(meatsOpen, "meats-open");
  await meatsOpen.goto(base + "/meats", { waitUntil: "load" });
  await meatsOpen.getByText("Example Oxtail").waitFor();
  const openText = await meatsOpen.locator("#meats-list").innerText();
  check(openText.includes("Example Oxtail") && openText.includes("Example Shrimp") && openText.includes("Out"), "an open window shows meats and the word Out");
  await meatsOpen.screenshot({ path: path.join(artifacts, "meats_open_390.png"), fullPage: false });
  await noOverflow(meatsOpen, "meats 390");
  await axe(meatsOpen, "meats");
  await meatsOpen.close();

  const meatsHoliday = await context.newPage();
  await meatsHoliday.setViewportSize({ width: 390, height: 844 });
  await arm(meatsHoliday, "meats-holiday");
  await meatsHoliday.goto(base + "/meats", { waitUntil: "load" });
  await meatsHoliday.waitForTimeout(400);
  const holidayText = await meatsHoliday.locator("body").innerText();
  check(holidayText.includes("The list goes up at 11:50 on open days."), "a schedule closure hides today's meats");
  check(!holidayText.includes("Example Oxtail"), "a closed holiday does not list meats");
  await meatsHoliday.close();

  const volunteer = await context.newPage();
  await volunteer.setViewportSize({ width: 390, height: 844 });
  await volunteer.addInitScript(() => {
    const orig = window.fetch;
    window.fetch = function (url, opts) {
      const body = opts && opts.body ? String(opts.body) : "";
      if (body.indexOf("action=meats_done") !== -1) {
        const button = document.getElementById("meats-done");
        window.__doneWasDisabled = !!(button && button.disabled);
      }
      return orig.apply(this, arguments);
    };
  });
  const volunteerNet = await arm(volunteer, "volunteer");
  await volunteer.goto(base + "/volunteer", { waitUntil: "load" });
  await volunteer.locator("#volunteer-code").fill("wrong words here");
  await volunteer.getByRole("button", { name: "Continue" }).click();
  await volunteer.getByText("That code is not right.").waitFor();
  await volunteer.screenshot({ path: path.join(artifacts, "volunteer_code_390.png"), fullPage: false });
  await volunteer.locator("#volunteer-code").fill("  Apple   River Chair ");
  await volunteer.getByRole("button", { name: "Continue" }).click();
  await volunteer.getByText("Online sign-ups this week: 2").waitFor();
  check(await volunteer.locator("#dash").isVisible(), "the right code opens the dashboard");
  check((await volunteer.locator("#leaders-tile").getAttribute("href")).includes("example-test"), "leaders open the sign-up sheet");
  await volunteer.screenshot({ path: path.join(artifacts, "volunteer_home_390.png"), fullPage: false });
  await volunteer.screenshot({ path: path.join(artifacts, "volunteer_390.png"), fullPage: false });
  await volunteer.locator("#meats").screenshot({ path: path.join(artifacts, "volunteer_meats_card_390.png") });
  await volunteer.setViewportSize({ width: 1280, height: 800 });
  await volunteer.screenshot({ path: path.join(artifacts, "volunteer_1280.png"), fullPage: false });
  await volunteer.setViewportSize({ width: 390, height: 844 });
  await volunteer.locator("#new-meat").fill("ox tial");
  await volunteer.getByText("Did you mean Oxtail?").waitFor();
  await volunteer.getByRole("button", { name: "Add to the list" }).click();
  await volunteer.waitForFunction(() => document.getElementById("meat-suggest").hidden);
  await volunteer.getByText("Print the meat sheet from the office computer.").first().waitFor();
  check(await volunteer.locator("#print-link .print-office-action").isHidden(), "a phone hides Print sheet");
  check(await volunteer.locator("a.vol-tile.print-office-action").isHidden(), "a phone hides the home Print sheet tile");
  check(await volunteer.locator("#print-link .print-office-help").isHidden(), "a phone hides the office printer line");
  await volunteer.locator("#print-link").scrollIntoViewIfNeeded();
  const phoneGap = await printOfficeGap(volunteer);
  check(Math.abs(phoneGap.homeGap - phoneGap.tileGap) <= 2, `phone home print gap ${phoneGap.homeGap} matches tiles ${phoneGap.tileGap}`);
  check(phoneGap.meatsGap >= phoneGap.tileGap - 2 && phoneGap.meatsGap <= phoneGap.tileGap + 4, `phone meats print gap ${phoneGap.meatsGap} matches tiles ${phoneGap.tileGap}`);
  await volunteer.screenshot({ path: path.join(artifacts, "print_office_phone_390.png"), fullPage: false });
  await volunteer.getByRole("button", { name: "Done" }).click();
  await volunteer.getByText("Saved. Print the meat sheet from the office computer.").waitFor();
  check(await volunteer.evaluate(() => window.__doneWasDisabled === true), "Done stays quiet while it saves");
  check(await volunteer.locator("#meats-done").isEnabled(), "Done works again after it saves");
  await volunteer.locator("#today-list").getByRole("button", { name: "Out", exact: true }).first().click();
  await volunteer.locator("#meat-status").getByText("Oxtail marked out.").waitFor();
  check(await volunteer.locator("#today-list .meat-note").innerText() === "Oxtail marked out.", "the out note sits on that row");
  const added = volunteerNet.posts.some((post) => post.body.includes("action=meats_add") && post.body.includes("confirm=Oxtail"));
  check(added, "a fuzzy meat is confirmed before it is saved");
  const donePost = volunteerNet.posts.some((post) => post.body.includes("action=meats_done"));
  check(donePost, "Done sends today's meats");
  check(!JSON.stringify(volunteerNet.posts).includes("example@"), "volunteer responses carry no email address");
  await volunteer.screenshot({ path: path.join(artifacts, "volunteer_meats_390.png"), fullPage: false });
  await volunteer.getByRole("button", { name: "Sign out" }).click();
  check(await volunteer.locator("#code-gate").isVisible(), "sign out locks the dashboard");
  await noOverflow(volunteer, "volunteer 390");
  await axe(volunteer, "volunteer");
  await volunteer.close();

  const officeDesk = await context.newPage();
  await officeDesk.setViewportSize({ width: 390, height: 844 });
  await officeDesk.addInitScript(() => {
    window.print = () => {};
    const query = "(hover: hover) and (pointer: fine) and (min-width: 900px)";
    const real = window.matchMedia.bind(window);
    window.matchMedia = (asked) => {
      if (asked === query) {
        return { matches: true, media: asked, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} };
      }
      return real(asked);
    };
  });
  await arm(officeDesk, "volunteer");
  await officeDesk.goto(base + "/volunteer", { waitUntil: "load" });
  await officeDesk.locator("#volunteer-code").fill("apple river chair");
  await officeDesk.getByRole("button", { name: "Continue" }).click();
  await officeDesk.getByText("Online sign-ups this week: 2").waitFor();
  const deskPrint = officeDesk.locator("#print-link .print-office-action");
  check(await deskPrint.isVisible(), "a desktop match shows Print sheet");
  check(await officeDesk.locator("a.vol-tile.print-office-action").isVisible(), "a desktop match shows the home Print sheet tile");
  check((await officeDesk.locator("#print-link .print-office-help").innerText()).includes("4 copies"), "the desktop line says it prints 4 copies");
  check(await officeDesk.locator("#print-link .print-office-note").isHidden(), "a desktop match hides the phone note");
  await officeDesk.locator("#print-link").scrollIntoViewIfNeeded();
  const deskGap = await printOfficeGap(officeDesk);
  check(Math.abs(deskGap.homeGap - deskGap.tileGap) <= 2, `desktop home print gap ${deskGap.homeGap} matches tiles ${deskGap.tileGap}`);
  check(deskGap.helpGap > 0 && deskGap.helpGap < deskGap.tileGap, `desktop help line gap ${deskGap.helpGap} sits under the tile`);
  check(deskGap.meatsGap >= deskGap.tileGap - 2 && deskGap.meatsGap <= deskGap.tileGap + 4, `desktop meats print gap ${deskGap.meatsGap} matches tiles ${deskGap.tileGap}`);
  await officeDesk.getByRole("button", { name: "Done" }).click();
  await officeDesk.locator("#meat-status").getByRole("link", { name: "Print meat sheet" }).waitFor();
  check(await officeDesk.locator("#meat-status").getByRole("link", { name: "Saved copy" }).count() === 1, "a saved desktop list links to the Doc");
  await officeDesk.screenshot({ path: path.join(artifacts, "print_office_desk_390.png"), fullPage: false });
  await officeDesk.locator("#print-link a").click();
  await officeDesk.getByRole("heading", { name: "Today's Meats" }).waitFor();
  check(await officeDesk.locator("#print-locked").isHidden(), "signing in on the volunteer page opens the meat sheet");
  await officeDesk.close();

  const contactsPage = await context.newPage();
  await contactsPage.setViewportSize({ width: 390, height: 844 });
  await contactsPage.addInitScript(() => localStorage.setItem("pantryVolunteerCode", "apple river chair"));
  contactsPage.on("dialog", (dialog) => {
    check(dialog.message() === "Are you sure?", "delete asks before it removes a contact");
    dialog.accept();
  });
  await arm(contactsPage, "contacts");
  await contactsPage.goto(base + "/volunteer/contacts", { waitUntil: "load" });
  await contactsPage.getByRole("heading", { name: "Example Creek" }).waitFor();
  check((await contactsPage.locator("body").innerText()).includes("Private. For pantry volunteers only."), "contacts say they are private");
  check((await contactsPage.locator("#contact-stores").innerText()).includes("Example Test Store"), "the store card names the example contact");
  check((await contactsPage.getByRole("link", { name: /Call/ }).getAttribute("href")) === "tel:+16065550100", "the call button uses the example number");
  const contactButtons = await contactsPage.locator("#contact-stores .button").evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height));
  check(contactButtons.length > 0 && contactButtons.every((height) => height >= 44), "contact buttons are at least 44 pixels");
  await contactsPage.locator("#contact-group").selectOption("Volunteer");
  check(await contactsPage.locator("#contact-location-row").isHidden(), "location is only for a store");
  await noOverflow(contactsPage, "contacts 390");
  await contactsPage.screenshot({ path: path.join(artifacts, "contacts_390.png"), fullPage: false });
  await contactsPage.getByRole("button", { name: "Delete" }).click();
  await contactsPage.locator("#contact-removed").getByRole("button", { name: "Undo" }).waitFor();
  await contactsPage.close();

  const helpSheet = await context.newPage();
  await helpSheet.setViewportSize({ width: 390, height: 844 });
  await arm(helpSheet, "links-public");
  await helpSheet.goto(base + "/more-help", { waitUntil: "load" });
  await helpSheet.getByRole("heading", { name: "Example Clinic" }).waitFor();
  await helpSheet.getByRole("button", { name: "Laurel" }).click();
  check(await helpSheet.locator("#health .help-card").first().isHidden(), "a sheet listing stays inside its county");
  check((await helpSheet.locator("#health .section-empty").innerText()).includes("Nothing listed for this county."), "an empty sheet topic says nothing is listed");
  await helpSheet.screenshot({ path: path.join(artifacts, "help_links_sheet_390.png"), fullPage: false });
  await helpSheet.close();

  const linksPage = await context.newPage();
  await linksPage.setViewportSize({ width: 390, height: 844 });
  await linksPage.addInitScript(() => localStorage.setItem("pantryVolunteerCode", "apple river chair"));
  linksPage.on("dialog", (dialog) => {
    check(dialog.message() === "Remove this link? You can undo this later.", "delete asks before it removes a link");
    dialog.accept();
  });
  await arm(linksPage, "links");
  await linksPage.goto(base + "/volunteer/links", { waitUntil: "load" });
  await linksPage.getByRole("heading", { name: "Example Clinic" }).waitFor();
  await linksPage.locator("#link-url").fill("https://example.com");
  await linksPage.getByRole("button", { name: "Add" }).click();
  await linksPage.getByText("The helper could not read that page. You can type the listing yourself.").waitFor();
  check(await linksPage.locator("#check-link").isVisible(), "a failed helper still opens the entry form");
  check(await linksPage.locator("#link-site").inputValue() === "https://example.com", "the pasted link is kept for typing");
  await linksPage.getByRole("button", { name: "Cancel" }).click();
  await linksPage.getByRole("button", { name: "Type it in myself" }).click();
  check(await linksPage.locator("#check-link").isVisible() && await linksPage.locator("#link-site").inputValue() === "", "Type it in myself opens an empty form");
  await linksPage.getByRole("button", { name: "Cancel" }).click();
  await linksPage.screenshot({ path: path.join(artifacts, "help_links_edit_390.png"), fullPage: false });
  await linksPage.locator("#link-url").fill("https://example.com/pantry");
  await linksPage.getByRole("button", { name: "Add" }).click();
  await linksPage.getByText("This looks like another food pantry.").waitFor();
  await linksPage.screenshot({ path: path.join(artifacts, "help_links_blocked_390.png"), fullPage: false });
  await linksPage.locator("#link-url").fill("https://example.com/clinic");
  await linksPage.getByRole("button", { name: "Add" }).click();
  await linksPage.getByText("Filled in by AI. Please check it.").waitFor();
  await linksPage.screenshot({ path: path.join(artifacts, "help_links_check_390.png"), fullPage: false });
  await linksPage.getByRole("button", { name: "Cancel" }).click();
  await linksPage.getByRole("button", { name: "Delete" }).click();
  await linksPage.locator("#removed-cards").getByRole("button", { name: "Undo" }).waitFor();
  await noOverflow(linksPage, "help links 390");
  await axe(linksPage, "help links");
  await linksPage.close();

  const addRecipe = await context.newPage();
  await addRecipe.setViewportSize({ width: 390, height: 844 });
  await addRecipe.addInitScript(() => localStorage.setItem("pantryVolunteerCode", "apple river chair"));
  await arm(addRecipe, "recipe");
  await addRecipe.goto(base + "/volunteer/recipe", { waitUntil: "load" });
  await addRecipe.getByText("Send recipes only. Never personal information.").waitFor();
  await addRecipe.locator("#recipe-form").waitFor();
  async function recipeStack(page) {
    return page.evaluate(() => {
      const problems = [];
      ["recipe-url", "recipe-text", "recipe-file", "recipe-markdown"].forEach((id) => {
        const control = document.getElementById(id);
        const label = document.querySelector(`label[for="${id}"]`);
        if (!control || !label) {
          problems.push(id + " missing");
          return;
        }
        if (control.closest("[hidden]")) return;
        const c = control.getBoundingClientRect();
        const l = label.getBoundingClientRect();
        if (l.width < 2 || c.width < 2) return;
        if (l.bottom > c.top + 1) problems.push(id + " label overlaps the control");
        if (c.top + 1 < l.top) problems.push(id + " control is above its label");
        const form = control.closest("form");
        const formWidth = form.getBoundingClientRect().width;
        if (c.width < formWidth - 8) problems.push(id + " is narrower than the form");
        if (control.tagName === "TEXTAREA" && getComputedStyle(control).resize !== "vertical") {
          problems.push(id + " can resize in more than one direction");
        }
      });
      return problems;
    });
  }
  const stack390 = await recipeStack(addRecipe);
  check(stack390.length === 0, stack390.length ? "recipe layout 390: " + stack390.join("; ") : "recipe labels sit above their controls at 390");
  await addRecipe.locator("#recipe-text").scrollIntoViewIfNeeded();
  await addRecipe.screenshot({ path: path.join(artifacts, "recipe_form_390.png"), fullPage: true });
  await addRecipe.setViewportSize({ width: 1280, height: 800 });
  const stack1280 = await recipeStack(addRecipe);
  check(stack1280.length === 0, stack1280.length ? "recipe layout 1280: " + stack1280.join("; ") : "recipe labels sit above their controls at 1280");
  await addRecipe.locator("#recipe-text").scrollIntoViewIfNeeded();
  await addRecipe.screenshot({ path: path.join(artifacts, "recipe_form_1280.png"), fullPage: true });
  await addRecipe.setViewportSize({ width: 390, height: 844 });
  await addRecipe.locator("#recipe-url").fill("https://example.com/recipe");
  await addRecipe.getByRole("button", { name: "Read the recipe" }).click();
  await addRecipe.getByText("Check this before saving").waitFor();
  check((await addRecipe.locator("#recipe-markdown").inputValue()).includes("Example Bean Soup"), "the recipe preview can be edited");
  check(!(await addRecipe.locator("#recipe-markdown").inputValue()).includes("photo.jpg"), "the recipe preview has no copied photo");
  await addRecipe.screenshot({ path: path.join(artifacts, "recipe_preview_390.png"), fullPage: false });
  await addRecipe.getByRole("button", { name: "Save for review" }).click();
  await addRecipe.getByText("Saved for review.").waitFor();
  await noOverflow(addRecipe, "add recipe 390");
  await axe(addRecipe, "add recipe");
  await addRecipe.close();

  const intakeShots = await open("/signup", "block");
  await intakeShots.page.setViewportSize({ width: 390, height: 844 });
  await intakeShots.page.locator("#first_name").fill("Example");
  await intakeShots.page.locator("#last_name").fill("Test");
  await intakeShots.page.locator("#email").fill("example@example.com");
  await intakeShots.page.locator("#phone").fill("(606) 555-0100");
  await intakeShots.page.locator("#ethnicity-group input[value='Caucasian/White']").check();
  await intakeShots.page.locator("#email").scrollIntoViewIfNeeded();
  await intakeShots.page.screenshot({ path: path.join(artifacts, "signup_email_phone_390.png"), fullPage: false });
  await intakeShots.page.locator("#ethnicity-group").scrollIntoViewIfNeeded();
  await intakeShots.page.screenshot({ path: path.join(artifacts, "signup_ethnicity_390.png"), fullPage: false });
  await intakeShots.page.locator("#step-next").click();
  await intakeShots.page.locator("#county").waitFor();
  check((await intakeShots.page.locator("#county").inputValue()) === "Whitley", "the county dropdown starts on Whitley");
  await intakeShots.page.locator("#county").scrollIntoViewIfNeeded();
  await intakeShots.page.screenshot({ path: path.join(artifacts, "signup_county_390.png"), fullPage: false });
  await intakeShots.page.locator("#street").fill("1 Example St");
  await intakeShots.page.locator("#zip").fill("40701");
  await intakeShots.page.locator("#step-next").click();
  await intakeShots.page.locator("#household_size").fill("2");
  await intakeShots.page.locator("#add-member").click();
  await intakeShots.page.locator("#member1_first").fill("Example");
  await intakeShots.page.locator("#member1_last").fill("Member");
  await intakeShots.page.locator("#member1_ethnicity-group input[value='Prefer not to answer']").check();
  await intakeShots.page.locator("#member1_ethnicity-group").scrollIntoViewIfNeeded();
  await intakeShots.page.screenshot({ path: path.join(artifacts, "signup_member_ethnicity_390.png"), fullPage: false });
  await intakeShots.page.locator("#step-next").click();
  await intakeShots.page.locator("#snap-group").waitFor();
  await intakeShots.page.locator("#snap-group input[value='Need SNAP Application Assistance']").check();
  await intakeShots.page.locator("#snap-group").scrollIntoViewIfNeeded();
  await intakeShots.page.screenshot({ path: path.join(artifacts, "signup_snap_390.png"), fullPage: false });
  await axe(intakeShots.page, "signup new fields");
  await intakeShots.page.close();

  const printPage = await context.newPage();
  await printPage.setViewportSize({ width: 390, height: 844 });
  await printPage.addInitScript(() => {
    localStorage.setItem("pantryVolunteerCode", "apple river chair");
    window.print = () => { window.__printed = true; };
  });
  await arm(printPage, "volunteer");
  await printPage.goto(base + "/volunteer/meats/print", { waitUntil: "load" });
  await printPage.getByRole("heading", { name: "Today's Meats" }).waitFor();
  check((await printPage.locator("#print-date").innerText()) === "Thursday, December 10, 2026", "the print page shows the full date");
  const dateSize = await printPage.locator("#print-date").evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  check(dateSize >= 28, "the meat sheet date is large");
  check((await printPage.locator("#print-list").innerText()).includes("Example Oxtail"), "the print page lists today's meats");
  check((await printPage.locator("#print-sheet").getAttribute("data-season")) === "winter", "December uses the winter decoration");
  const screenCopies = await printPage.locator(".print-copy").evaluateAll((nodes) => nodes.filter((node) => getComputedStyle(node).display !== "none").length);
  check(screenCopies === 1 && (await printPage.locator(".print-copy").count()) === 4, "the screen shows one copy and keeps four for the printer");
  const corners = await printPage.locator(".print-copy").first().locator("[data-corner]").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-corner")));
  check(JSON.stringify(corners) === JSON.stringify(["tl", "tr", "bl", "br"]), "decorations sit in all four corners");
  const ringWidth = await printPage.locator(".print-ring").first().evaluate((el) => parseFloat(getComputedStyle(el).borderTopWidth));
  check(ringWidth >= 6 && ringWidth <= 10, "a medium double border wraps the meat sheet");
  const cornerSize = await printPage.locator("[data-corner='tl']").first().evaluate((el) => el.getBoundingClientRect().width);
  check(cornerSize >= 120, "corner art is at least 1.25 inches");
  const ink = await printPage.evaluate(() => {
    function gray(value) {
      const match = String(value || "").match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (!match) return value === "none" || value === "transparent" || !value;
      return match[1] === match[2] && match[2] === match[3];
    }
    const bad = [];
    document.querySelectorAll(".print-copy svg [stroke], .print-copy svg [fill]").forEach((el) => {
      ["stroke", "fill"].forEach((name) => {
        const value = el.getAttribute(name);
        if (value && value !== "none" && !/^#(?:([0-9a-f])\1{2}|([0-9a-f]{2})\2\2)$/i.test(value) && !gray(value)) bad.push(value);
      });
    });
    [".print-ring", ".print-ring-inner", ".print-date", ".print-copy"].forEach((selector) => {
      const el = document.querySelector(selector);
      if (!el) return;
      const style = getComputedStyle(el);
      ["color", "borderTopColor", "backgroundColor"].forEach((name) => {
        if (!gray(style[name])) bad.push(selector + " " + style[name]);
      });
    });
    return bad;
  });
  check(ink.length === 0, ink.length ? "print art has color: " + ink.join(", ") : "print art is grayscale");
  const heavy = await printPage.locator(".print-frame svg [stroke], .print-frame svg [fill], .print-ring, .print-ring-inner").evaluateAll((nodes) => nodes.filter((node) => {
    const stroke = node.getAttribute && node.getAttribute("stroke");
    const fill = node.getAttribute && node.getAttribute("fill");
    const border = node.classList && (node.classList.contains("print-ring") || node.classList.contains("print-ring-inner"))
      ? getComputedStyle(node).borderTopColor
      : "";
    return stroke === "#000" || fill === "#000" || border === "rgb(0, 0, 0)";
  }).length);
  check(heavy === 0, "the frame is lighter than the black text");
  const ruleText = "Pick 2 meats. Please choose 2 different ones.";
  check((await printPage.locator(".print-rule").allInnerTexts()).every((text) => text === ruleText) && (await printPage.locator(".print-rule").count()) === 4, "the meat rule is on every print page");
  const ruleSize = await printPage.locator("#print-rule").evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  check(ruleSize >= 26, "the meat rule is large");
  await printPage.screenshot({ path: path.join(artifacts, "meats_print_390.png"), fullPage: false });
  await printPage.emulateMedia({ media: "print" });
  await printPage.setViewportSize({ width: 816, height: 1056 });
  const letter = await printPage.evaluate(() => {
    return [...document.querySelectorAll(".print-copy")].map((copy) => {
      const box = copy.getBoundingClientRect();
      const date = copy.querySelector(".print-date");
      const dateBox = date.getBoundingClientRect();
      const rule = copy.querySelector(".print-rule");
      const ruleBox = rule.getBoundingClientRect();
      const list = copy.querySelector(".meats-list").getBoundingClientRect();
      const ring = copy.querySelector(".print-ring").getBoundingClientRect();
      const style = getComputedStyle(copy);
      return {
        height: box.height,
        display: style.display,
        breakAfter: style.breakAfter,
        date: date.textContent,
        dateOverflow: date.scrollWidth - date.clientWidth,
        dateInside: dateBox.left >= box.left + 4 && dateBox.right <= box.right - 4 && dateBox.bottom <= box.bottom && dateBox.top >= box.top,
        dateBeforeList: dateBox.bottom <= ruleBox.top + 2 && ruleBox.bottom <= list.top + 2,
        rule: rule.textContent,
        ringInside: ring.left >= box.left && ring.right <= box.right && ring.top >= box.top && ring.bottom <= box.bottom,
        corners: copy.querySelectorAll("[data-corner]").length
      };
    });
  });
  check(letter.length === 4 && letter.every((page) => page.display !== "none" && page.corners === 4), "print emulation shows four decorated pages");
  check(letter[0].breakAfter === "page" && (letter[3].breakAfter === "auto" || letter[3].breakAfter === "avoid"), "page breaks sit between the copies and not after the last one");
  check(letter.every((page) => page.height > 900 && page.height < 1100 && page.date === "Thursday, December 10, 2026" && page.rule === "Pick 2 meats. Please choose 2 different ones." && page.dateOverflow < 2 && page.dateInside && page.dateBeforeList && page.ringInside), "each copy is one letter page and the full date and rule fit");
  await printPage.locator(".print-copy").first().screenshot({ path: path.join(artifacts, "meats_print_letter.png") });
  await printPage.locator("#print-copies").screenshot({ path: path.join(artifacts, "meats_print_letter_4.png") });
  await printPage.waitForFunction(() => window.__printed === true);
  const docLook = await context.newPage();
  await docLook.setViewportSize({ width: 816, height: 1100 });
  await docLook.setContent(`<!DOCTYPE html>
    <html><head><meta charset="utf-8"><style>
      body { margin: 0; background: #fff; color: #000; font-family: Georgia, serif; }
      .page { box-sizing: border-box; width: 816px; height: 1056px; padding: 28px; page-break-after: always; }
      .page:last-child { page-break-after: auto; }
      table { width: 100%; height: 100%; border-collapse: collapse; table-layout: fixed; }
      td { padding: 0; vertical-align: middle; text-align: center; }
      .corner { width: 144px; }
      img.corner { width: 144px; height: 144px; object-fit: contain; }
      img.edge-h { width: 100%; height: 56px; object-fit: fill; }
      img.edge-v { width: 56px; height: 100%; object-fit: fill; }
      .mid { vertical-align: top; text-align: left; padding: 8px 12px; background: #fff; }
      h1 { margin: 0 0 8px; font-size: 32pt; color: #000; }
      .date { margin: 0 0 8px; font-size: 28pt; font-weight: 700; color: #000; }
      .rule { margin: 0 0 12px; font-size: 26pt; font-weight: 700; color: #000; }
      li { font-size: 24pt; line-height: 1.35; color: #000; }
    </style></head><body>
    ${[1, 2, 3, 4].map(() => `<section class="page"><table>
      <tr><td class="corner"><img class="corner" src="${base}/images/meats/frame/winter-corner.png" alt=""></td><td><img class="edge-h" src="${base}/images/meats/frame/winter-edge-h.png" alt=""></td><td class="corner"><img class="corner" src="${base}/images/meats/frame/winter-corner.png" alt=""></td></tr>
      <tr><td><img class="edge-v" src="${base}/images/meats/frame/winter-edge-v.png" alt=""></td><td class="mid"><h1>Today's Meats</h1><p class="date">Thursday, December 10, 2026</p><p class="rule">Pick 2 meats. Please choose 2 different ones.</p><ul><li>Example Oxtail</li><li>Example Chicken</li><li><s>Example Ground Beef</s> Out</li><li>Example Fish</li></ul><p>While supplies last.</p></td><td><img class="edge-v" src="${base}/images/meats/frame/winter-edge-v.png" alt=""></td></tr>
      <tr><td class="corner"><img class="corner" src="${base}/images/meats/frame/winter-corner.png" alt=""></td><td><img class="edge-h" src="${base}/images/meats/frame/winter-edge-h.png" alt=""></td><td class="corner"><img class="corner" src="${base}/images/meats/frame/winter-corner.png" alt=""></td></tr>
    </table></section>`).join("")}
    </body></html>`, { waitUntil: "load" });
  await docLook.locator(".page").first().screenshot({ path: path.join(artifacts, "meats_doc_letter.png") });
  await docLook.close();
  await printPage.close();

  const reviewPage = await context.newPage();
  await reviewPage.setViewportSize({ width: 390, height: 844 });
  await reviewPage.addInitScript(() => localStorage.setItem("pantryVolunteerCode", "apple river chair"));
  reviewPage.on("dialog", (dialog) => {
    check(dialog.message() === "Are you sure?", "reject asks before it drops a recipe");
    dialog.accept();
  });
  await arm(reviewPage, "review");
  await reviewPage.goto(base + "/volunteer/recipes/review", { waitUntil: "load" });
  check(await reviewPage.locator("#review-rejected-heading").isHidden(), "rejected heading stays hidden until a recipe is rejected");
  await reviewPage.getByRole("button", { name: "Example Bean Soup" }).click();
  await reviewPage.getByRole("heading", { name: "Example Bean Soup" }).waitFor();
  check(await reviewPage.locator("script:not([src])").count() === 0, "recipe text is not turned into a script tag");
  check((await reviewPage.locator("#review-ingredients").innerText()).includes("1 can example beans"), "the review shows the ingredients");
  await reviewPage.screenshot({ path: path.join(artifacts, "recipe_review_390.png"), fullPage: false });
  await reviewPage.getByRole("button", { name: "Reject" }).click();
  await reviewPage.getByRole("button", { name: "Undo" }).waitFor();
  check(await reviewPage.locator("#review-rejected-heading").isVisible(), "rejected heading shows after a recipe is rejected");
  await reviewPage.close();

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
  await narrow.setViewportSize({ width: 1280, height: 800 });
  await noOverflow(narrow, "signup desktop");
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
