import { preview } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { routes, taxAndYearEndEnabled } from "../src/routes.ts";

const server = await preview({ preview: { host: "127.0.0.1", port: 5197 } });
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.MMP_BROWSER || "msedge",
  });
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  p.setDefaultTimeout(8000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const go = async (id) => {
    const route = routes.find((r) => r.id === id);
    await p.goto(server.resolvedUrls.local[0] + route.path.slice(1));
    await p.locator("main section").first().waitFor();
  };
  const byName = (name) => p.getByRole("button", { name, exact: true }).first();
  const click = (name) => byName(name).click();
  const dialog = (name) =>
    p
      .getByRole("dialog")
      .last()
      .getByRole("button", { name, exact: true })
      .click();
  const field = (name) => p.getByLabel(name, { exact: true }).first();
  const tr = p.locator("tbody tr");
  const search = async (value) => {
    await field("Search").fill(value);
    await click("Search");
  };
  const select = () =>
    tr.first().getByRole("button", { name: "Select" }).click();
  const text = (t) => p.getByText(t, { exact: true }).first().waitFor();
  if (taxAndYearEndEnabled) {
    await go("W4PSearch");
    await text("18 records");
    await p.screenshot({ path: ".test-output/demo-search.png" });
    await field("Tax year").fill("2010");
    await click("Search");
    await text("No matching records found.");
    assert.equal(await tr.count(), 0);
    await field("Tax year").fill("2025");
    await click("Search");
    await text("18 records");
    assert.equal(await tr.count(), 10);
    await click("Next page");
    assert.equal(await tr.count(), 8);
    await click("Name");
    await click("Name");
    assert.match(await tr.first().innerText(), /Warren Bell/);
    await search("Nair");
    await select();
    assert.equal(await field("Tax year").inputValue(), "2025");
    assert.equal(await field("Name").inputValue(), "Priya Nair");
    await click("Delete");
    await dialog("Cancel");
    await field("Extra withholding").fill("74.25");
    await field("Filing status").selectOption("Single");
    await click("Review");
    await dialog("Save");
    await dialog("OK");
    await p.reload();
    assert.equal(await field("Extra withholding").inputValue(), "74.25");
    await click("Delete");
    await dialog("Delete");
    await dialog("W-4P Search");
    await field("Tax year").fill("2025");
    await search("710243");
    await text("No matching records found.");
  }
  await go("PaymentSearch");
  await search("Reed");
  await text("Marcus Reed");
  const dl = p.waitForEvent("download");
  await click("Export");
  const csv = await readFile(await (await dl).path(), "utf8");
  assert(csv.includes("Marcus Reed") && !csv.includes("Priya Nair"));
  await select();
  await p.getByText("2026-11-01").waitFor();
  await tr.nth(1).getByRole("button").click();
  await field("Activity date").fill("2026-11-04");
  await field("Reissue").check();
  await dialog("Submit");
  await dialog("Payment Details");
  assert.equal(await field("Check number").inputValue(), "850002");
  assert.equal(await field("Check status").inputValue(), "Reissue requested");
  await go("PaymentHistory");
  await text("Reissue requested");
  await go("BeneficiarySearch");
  await search("Eleanor");
  await select();
  await text("Martin Hayes");
  await dialog("Add");
  await field("Name").fill("Riley Hayes");
  await click("Save");
  await dialog("Beneficiary Search");
  await search("Riley");
  await text("Riley Hayes");
  await go("DemandList");
  await select();
  await field("Change status").selectOption("Approved");
  await click("Save");
  await dialog("Demand Check Maintenance");
  assert.match(await tr.first().innerText(), /Approved/);
  await go("CheckExtraction");
  await field("Mid-Month").check();
  await field("Payment period").fill("102026");
  await click("Extract");
  await dialog("Check Proofs");
  assert(await field("Mid-Month").isChecked());
  await click("Proof List");
  await text("Mid-Month · 10/2026 · Sample report");
  if (taxAndYearEndEnabled) {
    await go("1099Print");
    await click("Print");
    await field("Yes").check();
    await click("Submit");
    await dialog("Year-End Menu");
    await go("1099RegisterSUB");
    await text("Eleanor Hayes");
    await p.screenshot({ path: ".test-output/demo-report.png" });
    await go("1099Gen");
    await click("Generate");
    await text("Preview only");
    await dialog("OK");
  }
  await go("Adj40B");
  await click("Demo data");
  await field("Sample recipient").selectOption("710246");
  await dialog("Switch recipient");
  await text("Calvin Brooks · 710246");
  assert.equal(await field("Beneficiary ID").inputValue(), "B46023");
  await go("CheckMasterDetail");
  assert.equal(await field("RPN").inputValue(), "710246");
  await click("Demo data");
  await dialog("Reset demo");
  await dialog("Restore records");
  await p.waitForURL(server.resolvedUrls.local[0]);
  await go("CheckMasterDetail");
  assert.equal(await field("RPN").inputValue(), "710241");
  if (taxAndYearEndEnabled) {
    await go("W4PSearch");
    await field("Tax year").fill("2025");
    await search("Nair");
    await select();
    assert.equal(await field("Extra withholding").inputValue(), "25.00");
  }
  assert.deepEqual(errors, []);
  console.log(
    "Passed demo record workflows and reset tests for active modules",
  );
} finally {
  await browser?.close();
  server.httpServer.close();
}
