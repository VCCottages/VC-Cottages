// Screenshot verification of the updated site
import { chromium } from "playwright";

const BASE = "http://localhost:3000";
const OUT = "/home/z/my-project/scripts";

const shots = [
  { name: "v2-home", hash: "#home", sel: null },
  { name: "v2-cottage", hash: "#cottage", sel: null },
  { name: "v2-gallery", hash: "#gallery", sel: null },
  { name: "v2-booking", hash: "#booking", sel: null },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

for (const s of shots) {
  await page.goto(`${BASE}/${s.hash}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/${s.name}.png` });
  console.log("saved", s.name);
}

// booking step 1 mode cards detail
await page.goto(`${BASE}/#booking`, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await page.screenshot({ path: `${OUT}/v2-booking-top.png` });

// mobile home
const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
await mob.goto(`${BASE}/#home`, { waitUntil: "networkidle" });
await mob.waitForTimeout(1000);
await mob.screenshot({ path: `${OUT}/v2-mobile.png` });
console.log("saved v2-mobile");

await browser.close();
console.log("done");
