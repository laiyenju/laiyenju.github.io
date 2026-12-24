// Share cards: one PNG (1200 × 630) for home, one per work (_data/works.yml), one per published note, as the sky over
// the city, the time and today's building are now (card.html draws them). The GitHub Action in .github/workflows/og.yml
// runs this and puts the images on the og branch, where _includes/seo.html finds them:
//   home.png, work-<slug>.png, <a note's file name without .md>.png
// By hand (needs Playwright: npm install playwright), into scripts/og/out/, which is not in git (--out <folder>: there):
//   node scripts/og/build.js                                    every card, now
//   node scripts/og/build.js --at 2026-12-24T16:42              at another moment, in the city's own time
//   node scripts/og/build.js --scene marinabay --only home      with another building; only the cards with this in their name
//   node scripts/og/build.js --title "Why design systems drift" one note's card, to try a title (title.png)

const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "../..");
const args = process.argv.slice(2), arg = (name) => { const i = args.indexOf("--" + name); return i < 0 ? null : args[i + 1]; };
const OWN = path.join(__dirname, "out"), OUT = path.resolve(arg("out") || OWN);
const CHECKIN = "https://raw.githubusercontent.com/laiyenju/laiyenju.github.io/checkin/location.json"; // as in assets/js/day.js

const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");
const bare = (v) => v.trim().replace(/^(["'])(.*)\1$/, "$2");

function frontMatter(file) {
  const m = read(file).match(/^---\n([\s\S]*?)\n---/), data = {};
  for (const line of m ? m[1].split("\n") : []) { const kv = line.match(/^(\w+):\s*(.*)$/); if (kv) data[kv[1]] = bare(kv[2]); }
  return data;
}
// _data/*.yml, read just far enough for the cards: a list of items, and the "key: text" lines at an item's own level
function items(file) {
  const list = [];
  for (const line of read(file).split("\n")) {
    const kv = line.match(/^(- |  )(\w+):\s*(.*)$/);
    if (!kv) continue;
    if (kv[1] === "- ") list.push({});
    list[list.length - 1][kv[2]] = bare(/^\s*["']/.test(kv[3]) ? kv[3] : kv[3].replace(/\s+#.*$/, ""));
  }
  return list;
}

function cards() {
  // home: Yen's own words, one sentence to a line (day.js BIO says the same in the third person)
  const list = [{ out: "home", kind: "home", title: (frontMatter("index.md").title || "hey, I'm Yen") + ".", sub: "I decide what gets built, then build some of it.\nI write down how those decisions get made." }];
  for (const w of items("_data/works.yml")) {
    list.push({ out: "work-" + w.slug, kind: "work", year: w.year, title: w.title, sub: w.sub });
    if (!fs.existsSync(path.join(ROOT, `works/${w.slug}.html`))) throw new Error(`works/${w.slug}.html is missing: the page this card is for (README 2.3.1)`);
  }
  for (const name of fs.readdirSync(path.join(ROOT, "published")).filter((f) => f.endsWith(".md")).sort()) {
    const data = frontMatter("published/" + name);
    if (data.sitemap === "false") continue; // left out of the public index, so no card either
    list.push({ out: name.replace(/\.md$/, ""), kind: "note", year: String(data.date || name).slice(0, 4), title: data.title || name });
  }
  return list;
}

(async () => {
  const at = arg("at"), only = arg("only"), title = arg("title"), scene = arg("scene");
  const todo = title ? [{ out: "title", kind: "note", year: String(new Date().getFullYear()), title }] : cards().filter((c) => !only || c.out.includes(only));
  // what is unusual about today, if Yen checked in (README 3.5). Without it, weekends and holidays are home
  const checkin = at || scene ? null : await fetch(CHECKIN).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (OUT === OWN) fs.rmSync(OUT, { recursive: true, force: true }); // no card of a note that is gone; another folder is not ours to empty
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    for (const { out, ...card } of todo) {
      await page.goto("file://" + path.join(__dirname, "card.html"));
      // throws when a font is missing, so a card in the wrong type is never published
      await page.evaluate(([card, now, at]) => render(card, { ...now, ms: at ? Date.parse(at + "Z") - siteSky.CITY.tz * 3600e3 : Date.now() }), [card, { days: items("_data/days.yml"), checkin, scene }, at]);
      await page.screenshot({ path: path.join(OUT, out + ".png") });
    }
  } finally { await browser.close(); }
  console.log(`${todo.length} cards in ${path.relative(process.cwd(), OUT) || "."}`);
})().catch((e) => { console.error(e.message); process.exit(1); });
