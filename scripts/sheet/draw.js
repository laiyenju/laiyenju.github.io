// Draws a building in its three states (by day, at night, as lines), to look at while making it (README 3.6):
//   node scripts/sheet/draw.js studio            → scripts/sheet/out/studio.png
//   node scripts/sheet/draw.js studio,home 2     two buildings, twice as large
// Needs Playwright (npm install playwright). Says how long each took to draw, and how large its SVG is.
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const [scene = "studio", k = "1.5", states = "day,night,line", dpr = "1"] = process.argv.slice(2);
const out = process.env.OUT || path.join(__dirname, "out");
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: states.split(",").length * Math.round(440 * k + 60), height: 800 }, deviceScaleFactor: +dpr });
  page.on("pageerror", (e) => console.log("error: " + e.message + (e.stack || "").split("\n").slice(0, 4).join("\n")));
  await page.goto(`file://${path.join(__dirname, "sheet.html")}?scene=${scene}&k=${k}&states=${states}`);
  for (const r of await page.evaluate(() => window.report)) console.log(JSON.stringify(r));
  const file = path.join(out, `${scene.split(",").length > 3 ? "all" : scene.replace(/,/g, "-")}.png`);
  await page.screenshot({ path: file, fullPage: true });
  console.log(file);
  await browser.close();
})();
