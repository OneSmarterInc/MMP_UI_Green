import { chromium } from "playwright-core";
import { preview } from "vite";
import {
  routes,
  taxAndYearEndEnabled,
  taxAndYearEndRoutes,
} from "../src/routes.ts";
import assert from "node:assert/strict";
const batch = Number(process.argv[2] || 0);
const server = await preview({ preview: { host: "127.0.0.1", port: 4188 } });
const base = server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.MMP_BROWSER || "msedge",
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).first();
  const click = async (name) => button(name).click();
  const visit = async (id) => {
    await page.goto(
      base + (routes.find((r) => r.id === id)?.path.slice(1) || ""),
    );
    await page.locator("h1").waitFor();
  };
  await visit();
  await button("Hide sidebar").hover();
  await button("Hide sidebar").getByRole("tooltip").waitFor();
  await page.mouse.move(600, 400);
  await button("Hide sidebar").focus();
  assert(await page.getByRole("tooltip").first().isVisible());
  await click("Hide sidebar");
  await click("Show sidebar");
  await page.keyboard.press("Control+k");
  const taskSearch = page
    .getByLabel("Find a task", { exact: true })
    .locator("input");
  await taskSearch.fill("Beneficiary Search");
  assert.equal(await page.locator("dialog a").count(), 1);
  if (!taxAndYearEndEnabled) {
    for (const term of ["W-4P", "1099", "Year-End", "Tax"]) {
      await taskSearch.fill(term);
      assert.equal(await page.locator("dialog a").count(), 0);
    }
  }
  await page.keyboard.press("Escape");
  await page.mouse.move(600, 82);
  if (!batch) {
    assert.equal(
      new Set(routes.map((r) => r.path)).size,
      taxAndYearEndEnabled ? 60 : 48,
    );
    if (!taxAndYearEndEnabled) {
      assert.doesNotMatch(
        await page.locator("body").innerText(),
        /year-end|1099|w-4p|tax/i,
      );
      const paths = taxAndYearEndRoutes.map((r) => r.path);
      await page.evaluate(
        (paths) => localStorage.setItem("mmp.favorites", JSON.stringify(paths)),
        paths,
      );
      for (const path of paths) {
        await page.goto(new URL(path, base).href);
        await page.waitForURL(base);
      }
      await page
        .locator("aside")
        .getByRole("button", { name: "Bookmarks" })
        .click();
      await page.getByRole("dialog").waitFor();
      assert.equal(await page.locator("dialog a").count(), 0);
      await page.keyboard.press("Escape");
      await page.evaluate(() => localStorage.removeItem("mmp.favorites"));
      await visit();
    }
    for (const link of await page.locator("main a").all()) {
      const path = await link.getAttribute("href");
      assert(routes.some((r) => r.path === path));
    }
    await page.setViewportSize({ width: 390, height: 820 });
    await click("Open menu");
    await click("Benefits & history");
    await page.getByRole("link", { name: "Pension Adjudication 40B" }).click();
    await page
      .getByRole("heading", { name: "Pension Adjudication 40B" })
      .waitFor();
    await click("Bookmark task");
    await click("Remove bookmark");
    await page.setViewportSize({ width: 1440, height: 900 });
    await visit();
  }
  if (batch === 1 || !batch)
    await page.screenshot({ path: ".test-output/home.png" });
  const ends = [0, 0, 12, 29, 37, 48, 56, 60];
  const list = batch ? routes.slice(ends[batch - 1], ends[batch]) : routes;
  for (const r of list) {
    await visit(r.id);
    await page.locator("main section").first().waitFor();
    if (r.report) await page.locator("tbody tr").first().waitFor();
    await page
      .getByText("Loading records…")
      .first()
      .waitFor({ state: "hidden" });
    assert.equal(await page.locator("main select:disabled").count(), 0);
    assert(
      !/could not be loaded|unavailable|removed record/i.test(
        await page.locator("main").innerText(),
      ),
      r.title,
    );
    assert.equal(await page.locator("h1").innerText(), r.title);
    assert((await page.locator("main section").count()) > 0, r.title);
    assert(
      !/\.aspx|DB2|btnExport|Legacy ID|\d+ controls/i.test(
        await page.locator("body").innerText(),
      ),
    );
    assert.equal(await page.locator("dialog[open]").count(), 0);
    for (const width of [1366, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 820 : 768 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        r.title + " " + width,
      );
      const spacing = await page
        .locator("main .filters,main .actions")
        .evaluateAll((groups) =>
          groups.every((group) => {
            const boxes = Array.from(group.querySelectorAll(".btn"), (btn) =>
              btn.getBoundingClientRect(),
            );
            return boxes.every((box, index) => {
              const prev = boxes[index - 1];
              return (
                !prev ||
                box.top >= prev.bottom ||
                Math.abs(box.left - prev.right - 8) < 1
              );
            });
          }),
        );
      assert(spacing, r.title + " action spacing at " + width);
      if (["PaymentSearch", "ReportGenerator"].includes(r.id)) {
        const boxes = await page
          .locator(".filters .btn")
          .evaluateAll((buttons) =>
            buttons.map((b) => b.getBoundingClientRect().top),
          );
        assert.equal(
          await page
            .locator(".filters")
            .getByRole("button", { name: "Export" })
            .count(),
          1,
        );
        if (width === 1366)
          assert.equal(new Set(boxes).size, 1, r.title + " inline export");
        if (r.id === "ReportGenerator") {
          assert.equal(boxes[3], boxes[4]);
          await page.screenshot({
            path: ".test-output/reporting-" + width + ".png",
          });
        }
      }
      if (r.id === "WorkHistory")
        assert.equal(
          await page
            .locator(".panelHeading")
            .getByRole("button", { name: "Export" })
            .count(),
          1,
        );
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    if (r.id === "ReportGenerator") {
      await click("Clear List");
      assert(await button("Export").isDisabled());
      await click("AGE 62");
      await page.locator("tbody tr").first().waitFor();
      assert(await button("Export").isEnabled());
    }
    if (
      [
        "Adj40B",
        "CheckMenu",
        "DemandCheck",
        "PaymentMethods",
        "EOYReports",
        "Tax",
      ].includes(r.id)
    )
      await page.screenshot({ path: ".test-output/" + r.id + ".png" });
    if (r.id === "Adj40B") {
      assert.equal(await page.locator("tbody tr").count(), 5);
      await click("Quote");
      await page.getByRole("dialog").waitFor();
    }
    if (r.id === "CheckExtraction") {
      await page.getByLabel("Bonus").check();
      await page.getByPlaceholder("MMYYYY").fill("012027");
      await click("Extract");
      await page.getByText(/Bonus extraction staged/).waitFor();
    }
    if (r.id === "CheckMenu") {
      assert.equal(
        await page.getByRole("button", { name: "Select", exact: true }).count(),
        12,
      );
      await button("Select").click();
      await page.getByPlaceholder("MMYYYY").waitFor();
      await click("Back");
      for (const i of [3, 5, 10, 11]) {
        await page
          .getByRole("button", { name: "Select", exact: true })
          .nth(i)
          .click();
        await page.getByRole("dialog").getByText("No", { exact: true }).click();
      }
    }
    if (r.id === "DemandCheck") {
      await click("Delete");
      await page.getByRole("dialog").getByText("Cancel").click();
    }
    if (r.id === "PaymentMethods") {
      await click("New Bank");
      await click("Save");
      await page.getByText(/Bank details saved/).waitFor();
      await click("OK");
      await click("New Bank");
      await page.getByRole("dialog").getByText("Cancel").click();
    }
    if (r.id === "EOYMenu") {
      await page
        .getByRole("button", { name: "Select", exact: true })
        .last()
        .click();
      await page.getByRole("dialog").waitFor();
    }
    if (r.id === "1099Print") {
      await click("Print");
      await button("Submit").waitFor();
    }
    if (r.id === "W4PSearch") {
      await page.getByLabel("Tax year").fill("2026");
      await click("Search");
      await page.getByText("18 records", { exact: true }).waitFor();
      assert.equal(await page.locator("tbody tr").count(), 10);
    }
  }
  assert.deepEqual(errors, []);
  console.log("Verified overview and", list.length, "routes");
} finally {
  await browser?.close();
  server.httpServer.close();
}
