import assert from "node:assert/strict";
import { once } from "node:events";
import { chromium } from "playwright";
import { createPreviewServer } from "../scripts/serve.mjs";
import { auditStations } from "./stations-browser.mjs";

const server = createPreviewServer().listen(0, "127.0.0.1");
await once(server, "listening");
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;

const button = (page, name) => page.getByRole("button", { name, exact: true });
const number = (page, label) => page.getByRole("spinbutton", { name: label, exact: true });
const guide = (page) => page.getByRole("complementary", { name: "Station guide" });
async function startStation(page, location) {
  await page.getByRole("dialog", { name: `${location} guide` }).waitFor();
  await button(page, "Start station").click();
  await guide(page).waitFor();
}

try {
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "light" });
  const page = await context.newPage();
  const external = [];
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await context.route("**/*", (route) => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    external.push(route.request().url());
    return route.abort();
  });
  assert.equal((await page.goto(origin)).status(), 200);
  await page.getByRole("heading", { name: "Small fixes. Big opening day." }).waitFor();
  assert.match(await page.locator("body").evaluate((element) => getComputedStyle(element).backgroundImage), /data:image\/svg/);
  await page.waitForFunction(() => getComputedStyle(document.querySelector(".home-copy")).opacity === "1");
  await page.screenshot({ path: "/tmp/event-lab-home-light.png", animations: "disabled" });
  assert.equal(await page.locator(".station-card").count(), 11);
  assert.equal(await page.locator('.journey-stop[data-next] h4').textContent(), "Merch desk");
  assert.equal(await page.getByRole("progressbar").getAttribute("value"), "0");
  const finish = page.locator(".journey-goal");
  await page.waitForFunction(() => document.querySelector(".journey-goal")?.classList.contains("reveal-ready"));
  assert.equal(await finish.evaluate((element) => getComputedStyle(element).opacity), "0");
  await finish.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => getComputedStyle(document.querySelector(".journey-goal")).opacity === "1");
  for (const card of await page.locator(".station-card").all()) await card.scrollIntoViewIfNeeded();
  await page.screenshot({ path: "/tmp/event-lab-path.png", fullPage: true, animations: "disabled" });
  await page.evaluate(() => window.scrollTo(0, 0));
  await button(page, "Dark theme").click();
  assert.equal(await button(page, "Dark theme").getAttribute("aria-pressed"), "true");
  await page.reload();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
  assert.match(await page.locator("body").evaluate((element) => getComputedStyle(element).backgroundImage), /data:image\/svg/);
  await page.waitForFunction(() => getComputedStyle(document.querySelector(".home-copy")).opacity === "1");
  await page.screenshot({ path: "/tmp/event-lab-home-dark.png", animations: "disabled" });
  await button(page, "Reset progress").click();
  await page.getByRole("alertdialog", { name: "Start the event again?" }).waitFor();
  assert.equal(await button(page, "Cancel").evaluate((element) => element === document.activeElement), true);
  await page.keyboard.press("Escape");
  assert.equal(await page.getByRole("alertdialog").count(), 0);
  await button(page, "How to play").click();
  await page.getByRole("dialog", { name: "How to play Event Lab" }).waitFor();
  await button(page, "Done").click();
  await button(page, "Start the fundraiser").click();
  await page.getByRole("heading", { name: "Approve the shirt order", level: 1 }).waitFor();
  await startStation(page, "Merch desk");
  assert.equal(await page.locator("body").evaluate((element) => getComputedStyle(element).backgroundImage), "none");
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
  await page.waitForFunction(() => getComputedStyle(document.querySelector(".outcome")).opacity === "1");
  await page.screenshot({ path: "/tmp/event-lab-station-dark.png", fullPage: true, animations: "disabled" });
  await guide(page).locator('[aria-current="step"]').filter({ hasText: "Try a change" }).waitFor();
  await button(page, "Open station guide").click();
  await page.getByRole("dialog", { name: "Merch desk guide" }).waitFor();
  await page.keyboard.press("Escape");
  assert.equal(await page.getByRole("dialog").count(), 0);
  assert.equal(await page.getByTestId("live-total").textContent(), "$48.00");
  await button(page, "$5 shipping").click();
  assert.equal(await page.getByTestId("live-total").textContent(), "$68.00");
  await guide(page).locator('[aria-current="step"]').filter({ hasText: "Find the mistake" }).waitFor();
  await button(page, "Inspect quote").click();
  await guide(page).locator('[aria-current="step"]').filter({ hasText: "Fix the math" }).waitFor();
  assert.ok((await guide(page).boundingBox())?.y >= 0);
  await page.getByText("The quote adds $20.00 beyond the shirt subtotal.").waitFor();
  await button(page, "Build a repair").click();
  for (const part of ["Add Shirts", "Add Multiply", "Add Unit price", "Add Plus", "Add Shipping"]) await button(page, part).click();
  await button(page, "Use formula").click();
  assert.equal(await page.getByTestId("live-total").textContent(), "$53.00");
  await button(page, "One shirt").click();
  await button(page, "Save test").click();
  await button(page, "Verify repair").click();
  await page.getByText("Add a test that catches the per-shirt shipping error.").waitFor();
  await page.reload();
  await startStation(page, "Merch desk");
  await page.getByRole("heading", { name: "Approve the shirt order", level: 1 }).waitFor();
  assert.equal(await page.getByLabel("Spreadsheet formula").inputValue(), "=B2*C2+D2");
  await button(page, "Group order").click();
  await button(page, "Save test").click();
  await button(page, "Verify repair").click();
  await button(page, "Continue to supply room").click();

  await startStation(page, "Supply room");
  await page.getByRole("heading", { name: "Pack the welcome kits", level: 1 }).waitFor();
  await number(page, "Notebooks").fill("7");
  await button(page, "Inspect count").click();
  await button(page, "Build a repair").click();
  await button(page, "Sum through Notebooks").click();
  await page.getByRole("link", { name: "the scenario controls" }).click();
  await page.getByRole("heading", { name: "Pack the welcome kits", level: 1 }).waitFor();
  assert.match(page.url(), /#station\/kits$/);
  await button(page, "Save test").click();
  await button(page, "Verify repair").click();
  await button(page, "Continue to box office").click();

  await startStation(page, "Box office");
  await page.getByRole("heading", { name: "Open ticket sales", level: 1 }).waitFor();
  await context.setOffline(true);
  await number(page, "Student tickets").fill("6");
  await button(page, "Inspect forecast").click();
  await button(page, "Build a repair").click();
  await page.getByLabel("Spreadsheet formula").fill("=B2*D$2");
  await button(page, "Save test").click();
  await number(page, "Student tickets").fill("0");
  await button(page, "Save test").click();
  await button(page, "Verify repair").click();
  await button(page, "Continue to snack stand").click();

  const laterStations = [
    ["Snack stand", "=B2*C2*(1-D2/100)", "print desk"],
    ["Print desk", "=B2*C2+E$2", "refund desk"],
    ["Refund desk", "=B2-C2", "check-in"],
    ["Check-in", "=SUM(B2:C3)", "room map"],
    ["Room map", "=B2*(C2-D2)", "volunteer desk"],
    ["Volunteer desk", "=B2/C2", "sponsor desk"],
    ["Sponsor desk", "=B2+C2+B2*D2/100", "closeout booth"],
    ["Closeout booth", "=B2+C2-D2-E2", null],
  ];
  for (const [location, formula, next] of laterStations) {
    await page.getByRole("dialog", { name: `${location} guide` }).waitFor();
    await button(page, "Load example inputs").click();
    await guide(page).waitFor();
    await button(page, "Inspect result").click();
    await button(page, "Build a repair").click();
    await page.getByLabel("Spreadsheet formula").fill(formula);
    await button(page, "Save test").click();
    if (location === "Closeout booth") {
      await number(page, "Refunds ($)").fill("0");
      await button(page, "Save test").click();
    }
    await button(page, "Verify repair").click();
    await button(page, next ? `Continue to ${next}` : "View event report").click();
  }
  await page.getByRole("heading", { name: "The event is ready", level: 1 }).waitFor();
  await page.getByText("11 of 11 stations verified").waitFor();
  await context.setOffline(false);
  await page.reload();
  await page.getByRole("heading", { name: "The event is ready", level: 1 }).waitFor();

  const mobile = await browser.newContext({ viewport: { width: 375, height: 760 }, isMobile: true, deviceScaleFactor: 1, hasTouch: true, reducedMotion: "reduce", colorScheme: "dark" });
  await mobile.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get() { throw new Error("Blocked by browser"); } });
  });
  const mobilePage = await mobile.newPage();
  await mobilePage.goto(origin);
  await mobilePage.getByText("Progress lasts for this session.").waitFor();
  await mobilePage.screenshot({ path: "/tmp/event-lab-mobile-dark.png", fullPage: true });
  assert.equal(await mobilePage.locator("html").getAttribute("data-theme"), "dark");
  assert.equal(await mobilePage.locator(".reveal-ready").count(), 0);
  assert.equal(await mobilePage.locator(".station-card").last().evaluate((element) => getComputedStyle(element).opacity), "1");
  assert.ok(await mobilePage.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await button(mobilePage, "Dark theme").click();
  assert.equal(await mobilePage.locator("html").getAttribute("data-theme"), "light");
  await button(mobilePage, "Start the fundraiser").click();
  await startStation(mobilePage, "Merch desk");
  await button(mobilePage, "$5 shipping").click();
  assert.equal(await mobilePage.getByTestId("live-total").textContent(), "$68.00");
  assert.ok(await mobilePage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await button(mobilePage, "Reset progress").click();
  await button(mobilePage, "Cancel").click();
  assert.equal(await mobilePage.getByTestId("live-total").textContent(), "$68.00");
  await button(mobilePage, "Reset progress").click();
  await button(mobilePage, "Start over").click();
  assert.equal(await mobilePage.locator("html").getAttribute("data-theme"), "light");
  await button(mobilePage, "Start the fundraiser").click();
  await startStation(mobilePage, "Merch desk");
  assert.equal(await mobilePage.getByTestId("live-total").textContent(), "$48.00");

  const shared = await browser.newContext({ colorScheme: "light" });
  const merchTab = await shared.newPage();
  const supplyTab = await shared.newPage();
  await Promise.all([merchTab.goto(origin), supplyTab.goto(origin)]);
  await button(merchTab, "Open Merch desk").click();
  await button(supplyTab, "Open Supply room").click();
  await startStation(merchTab, "Merch desk");
  await startStation(supplyTab, "Supply room");
  await button(merchTab, "$5 shipping").click();
  await number(supplyTab, "Notebooks").fill("7");
  await merchTab.reload();
  await startStation(merchTab, "Merch desk");
  await merchTab.getByRole("heading", { name: "Approve the shirt order", level: 1 }).waitFor();
  assert.equal(await merchTab.getByTestId("live-total").textContent(), "$68.00");
  await supplyTab.reload();
  await startStation(supplyTab, "Supply room");
  assert.equal(await number(supplyTab, "Notebooks").inputValue(), "7");

  await merchTab.evaluate(() => localStorage.setItem("unrelated-app:keep", "yes"));
  await button(merchTab, "Dark theme").click();
  await supplyTab.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  await button(merchTab, "Reset progress").click();
  await button(merchTab, "Cancel").click();
  assert.equal(await merchTab.getByTestId("live-total").textContent(), "$68.00");
  await button(merchTab, "Reset progress").click();
  await button(merchTab, "Start over").click();
  await supplyTab.waitForFunction(() => document.getElementById("input-B4")?.value === "0");
  assert.equal(await merchTab.evaluate(() => localStorage.getItem("unrelated-app:keep")), "yes");
  assert.equal(await merchTab.locator("html").getAttribute("data-theme"), "dark");
  assert.equal(await merchTab.getByRole("progressbar").getAttribute("value"), "0");
  await merchTab.reload();
  assert.equal(await merchTab.locator(".journey-stop[data-complete]").count(), 0);
  await button(merchTab, "Start the fundraiser").click();
  await startStation(merchTab, "Merch desk");
  assert.equal(await merchTab.getByTestId("live-total").textContent(), "$48.00");

  assert.deepEqual(external, []);
  assert.deepEqual(errors, []);
  await auditStations(browser, origin);
  console.log("Browser checks passed: all missions, scroll reveals, reduced motion, persistent themes, mobile layouts, offline completion, draft recovery, and cross-tab and session-only reset.");
} finally {
  await browser?.close();
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}
