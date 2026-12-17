// Run after npm run build. Captures the real demo routes with the installed browser.
import { preview } from "vite";
import { chromium } from "playwright-core";
import { mkdir, writeFile } from "node:fs/promises";
import { routes } from "../src/routes.ts";
const server = await preview({ preview: { host: "127.0.0.1", port: 4195 } });
const dir = ".test-output/" + (process.argv[2] || "audit");
await mkdir(dir, { recursive: true });
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.MMP_BROWSER || "msedge",
  });
  const page = await browser.newPage(),
    board = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.setDefaultTimeout(6000);
  await page.goto(server.resolvedUrls.local[0]);
  await page.locator("h1").waitFor();
  await page.evaluate(() => document.fonts.ready);
  const dimensions = [
    [1440, 900],
    [1366, 768],
    [390, 820],
  ];
  const figures = {},
    info = [];
  for (const [w] of dimensions) figures[w] = [];
  for (const [index, r] of routes.entries()) {
    await page.evaluate((path) => {
      history.pushState({ key: path }, "", path);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }, r.path);
    await page
      .getByRole("heading", { level: 1, name: r.title, exact: true })
      .waitFor();
    await page.locator("main section").first().waitFor();
    await page
      .getByText("Loading records…")
      .first()
      .waitFor({ state: "hidden" });
    if (r.report) await page.locator("tbody tr").first().waitFor();
    for (const [width, height] of dimensions) {
      await page.setViewportSize({ width, height });
      const stats = await page.evaluate(async () => {
        await document.fonts.ready;
        const main = document.querySelector("main");
        const all = (sel) => [...main.querySelectorAll(sel)];
        const fields = all(".field input,.field select");
        return {
          height: Math.ceil(main.getBoundingClientRect().bottom),
          overflow: document.documentElement.scrollWidth - innerWidth,
          wide: fields
            .filter((e) => e.clientWidth > 300)
            .map((e) => e.name + "=" + e.clientWidth),
          cut: fields
            .filter((e) => e.scrollWidth > e.clientWidth + 1)
            .map((e) => e.name),
          tables: all(".scroll").map((e) =>
            Math.max(0, e.scrollWidth - e.clientWidth),
          ),
          clippedActions: all(".rowAction .btn").some(
            (b) => b.getBoundingClientRect().right > innerWidth,
          ),
        };
      });
      info.push({ id: r.id, width, ...stats });
      const filename = width + "-" + r.id + ".png";
      const shot = await page.screenshot({
        path: dir + "/" + filename,
        fullPage: true,
        animations: "disabled",
      });
      figures[width].push({
        label: index + 1 + " " + r.title,
        src: shot.toString("base64"),
      });
    }
    if ((index + 1) % 12 === 0) {
      for (const [w] of dimensions) {
        const mobile = w < 740,
          columns = mobile ? 6 : 3,
          cell = mobile ? 208 : 470;
        await board.setViewportSize({ width: columns * cell, height: 300 });
        await board.setContent(
          "<style>body{margin:0;display:grid;grid-template-columns:repeat(" +
            columns +
            ",1fr);background:#c8d1d7;font: bold 13px Arial}article{overflow:hidden;margin:2px}div{background:#172632;color:white;padding:4px}img{display:block;width:" +
            (mobile ? "100%" : "120%") +
            ";margin-left:" +
            (mobile ? "0" : "-20%") +
            ";}</style>" +
            figures[w]
              .map(
                (f) =>
                  "<article><div>" +
                  f.label +
                  '</div><img src="data:image/png;base64,' +
                  f.src +
                  '"></article>',
              )
              .join(""),
        );
        await board.evaluate(async () => {
          document.body.style.height = "max-content";
          document.body.style.gridAutoRows = "max-content";
          await Promise.all([...document.images].map((x) => x.decode()));
        });
        await board.screenshot({
          path: dir + "/sheet-" + w + "-" + (index + 1) / 12 + ".png",
          fullPage: true,
        });
        figures[w] = [];
      }
      console.log(index + 1, "routes captured");
    }
  }
  await writeFile(dir + "/layout.json", JSON.stringify(info, null, 2));
  const issues = info.filter(
    (i) =>
      i.overflow > 0 ||
      i.cut.length ||
      i.clippedActions ||
      (i.width > 740 && i.tables.some((t) => t > 0)),
  );
  console.log("Errors", errors, "Layout issues", issues);
  if (errors.length || issues.length) process.exitCode = 1;
} finally {
  await browser?.close();
  server.httpServer.close();
}
