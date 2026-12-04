import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const stations = [
  ["order", "Merch desk", null, [], "$53.00"],
  ["kits", "Supply room", null, ["Include notebooks"], "27"],
  ["tickets", "Box office", "Use each group’s count; keep the price in row 2", ["Equal groups", "No student sales"], "$80.00"],
  ["snacks", "Snack stand", "Subtotal × (1 − discount ÷ 100)", ["Discount a $60 subtotal"], "$54.00"],
  ["printing", "Print desk", "Sheets × unit price + setup fee kept in row 2", ["Charge setup on both jobs"], "$42.00"],
  ["refunds", "Refund desk", "Sales received − refunds issued", ["Issue a $15 refund"], "$80.00"],
  ["checkin", "Check-in", "Sum both gates and both time slots: B2 through C3", ["Arrivals in all four cells"], "54"],
  ["seating", "Room map", "Rows × (seats per row − blocked per row)", ["Block seats in six rows"], "36"],
  ["volunteers", "Volunteer desk", "Volunteers ÷ tables", ["Share 12 volunteers across 4 tables"], "3"],
  ["sponsors", "Sponsor desk", "Both donations + match on eligible donations only", ["Include donations that cannot be matched"], "$125.00"],
  ["closeout", "Closeout booth", "Ticket receipts + merch receipts − refunds − booth fee", ["Refund with no booth fee", "Booth fee with no refund"], "$115.00"],
];
const button = (page, name) => page.getByRole("button", { name, exact: true });

export async function auditStations(browser, origin) {
  await mkdir("/tmp/event-lab-stations", { recursive: true });
  for (const [size, viewport, colorScheme] of [["desktop", { width: 1440, height: 1000 }, "light"], ["mobile", { width: 375, height: 760 }, "dark"]]) {
    const context = await browser.newContext({ viewport, reducedMotion: "reduce", colorScheme });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    try {
      for (const [id, location, repair, examples, eventTotal] of stations) {
        await page.goto(`${origin}/#station/${id}`);
        const intro = page.getByRole("dialog", { name: `${location} guide` });
        await intro.waitFor();
        assert.match(await intro.textContent(), /To finish: repair the formula, save/);
        await button(page, "Start station").click();
        const guide = page.getByRole("complementary", { name: "Station guide" });
        await guide.locator('[aria-current="step"]').filter({ hasText: "Try a change" }).waitFor();
        await button(page, "Try the starter example").click();
        await guide.locator('[aria-current="step"]').filter({ hasText: "Find the mistake" }).waitFor();
        await guide.getByRole("button", { name: "Go to this step" }).click();
        await page.getByRole("heading", { name: "Understand the original mistake" }).waitFor();
        if (id === "tickets" || id === "printing") {
          // Inspection must start on the copied row that contains the visible error.
          assert.equal(await page.locator('.receipt-line[aria-pressed="true"] strong').textContent(), id === "tickets" ? "Student revenue" : "Flyer estimate");
          assert.match(await page.locator(".sheet-header").textContent(), id === "tickets" ? /C3=B3\*D3/ : /D3=B3\*C3\+E3/);
          await page.screenshot({ path: `/tmp/event-lab-stations/${size}-${id}-inspect.png`, fullPage: true });
        }
        await button(page, "Build a repair").click();
        if (id === "order") {
          for (const part of ["Shirts", "Multiply", "Unit price", "Plus", "Shipping"]) await button(page, `Add ${part}`).click();
          await button(page, "Use formula").click();
        } else if (id === "kits") {
          await button(page, "Sum through Notebooks").click();
        } else {
          await button(page, repair).click();
          assert.equal(await button(page, repair).getAttribute("aria-pressed"), "true");
        }
        await guide.locator('[aria-current="step"]').filter({ hasText: "Test your fix" }).waitFor();
        // A working formula alone must not silently finish the station.
        await button(page, "Verify repair").click();
        await button(page, "Return to test examples").click();
        assert.equal(await page.locator("#tests-title").evaluate((element) => document.activeElement === element), true);
        if (size === "mobile") {
          const guideBounds = await guide.boundingBox();
          const titleBounds = await page.locator("#tests-title").boundingBox();
          assert.ok(titleBounds.y >= guideBounds.y + guideBounds.height - 1, `${id}: sticky guide covers the focused test heading`);
          if (id === "tickets") await page.screenshot({ path: "/tmp/event-lab-stations/mobile-tickets-tests.png" });
        }
        assert.equal(await page.getByRole("heading", { name: "Repair verified", exact: true }).count(), 0);
        if (id === "order") {
          await button(page, "Group order").click();
          await button(page, "Save test").click();
        } else {
          for (const example of examples) {
            await button(page, `Load test: ${example}`).click();
            await page.locator(".test-example-why").waitFor();
            await button(page, "Save test").click();
          }
        }
        assert.match(await page.getByRole("group", { name: "Test requirements", exact: true }).textContent(), new RegExp(`${examples.length || 1} of ${examples.length || 1} useful tests saved`));
        if (id === "tickets") {
          await button(page, "Keep the adult count and the price fixed").click();
          await button(page, "Verify repair").click();
          await button(page, "Return to your formula").click();
          await button(page, repair).click();
        }
        await button(page, "Verify repair").click();
        await page.getByRole("heading", { name: "Repair verified", exact: true }).waitFor();
        assert.equal(await page.getByTestId("live-total").textContent(), eventTotal);
        assert.equal(await page.locator(".test-requirements > span:not([data-covered])").count(), 0);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${size}: ${id} overflows`);
        await page.screenshot({ path: `/tmp/event-lab-stations/${size}-${id}-verified.png`, fullPage: true });
      }
      assert.deepEqual(errors, []);
      console.log(`${size}: completed all 11 stations using visible instructions, repair controls, and suggested tests without typing formulas.`);
    } finally {
      await context.close();
    }
  }
}
