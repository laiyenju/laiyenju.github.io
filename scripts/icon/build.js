// Makes the two pictures of the tab's icon from assets/favicon.svg, in its light colours, for what cannot show the SVG:
//   favicon.ico                    32 × 32, a PNG in an ICO file: old browsers, which ask for /favicon.ico by themselves
//   assets/apple-touch-icon.png    180 × 180, the iOS home screen. Square: iOS rounds the corners, and fills clear ones with black
// Run after changing assets/favicon.svg (needs Playwright: npm install playwright): node scripts/icon/build.js

const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "../..");
const svg = fs.readFileSync(path.join(ROOT, "assets/favicon.svg"), "utf8");
const square = svg.replace(' rx="12"', "");
if (square === svg) throw new Error('assets/favicon.svg has no rx="12" to take out for the square icon');

// one PNG in an ICO file: the 6-byte header, the 16-byte entry, the PNG as it is
function ico(png, size) {
  const head = Buffer.alloc(22);
  head.writeUInt16LE(1, 2); // an icon
  head.writeUInt16LE(1, 4); // one picture
  head.writeUInt8(size, 6); head.writeUInt8(size, 7);
  head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); // colour planes, bits per pixel
  head.writeUInt32LE(png.length, 14); head.writeUInt32LE(head.length, 18);
  return Buffer.concat([head, png]);
}

(async () => {
  const browser = await chromium.launch();
  const shot = async (source, size) => {
    const page = await browser.newPage({ viewport: { width: size, height: size }, colorScheme: "light" });
    await page.setContent(`<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${source}`);
    const png = await page.screenshot({ omitBackground: true });
    await page.close();
    return png;
  };
  fs.writeFileSync(path.join(ROOT, "favicon.ico"), ico(await shot(svg, 32), 32));
  fs.writeFileSync(path.join(ROOT, "assets/apple-touch-icon.png"), await shot(square, 180));
  await browser.close();
  console.log("wrote favicon.ico, assets/apple-touch-icon.png");
})();
