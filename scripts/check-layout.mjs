// Opens a URL at phone, tablet and desktop widths in the installed Chrome and fails on horizontal page overflow.
// usage: node scripts/check-layout.mjs http://localhost:5170/ [--shots dir]
import puppeteer from 'puppeteer-core';

const url = process.argv[2] ?? 'http://localhost:5170/';
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const executablePath = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await puppeteer.launch({ executablePath, headless: 'new' });
let failed = false;
for (const [w, h] of [[390, 844], [768, 1024], [1440, 900]]) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h });
  await page.goto(url, { waitUntil: 'networkidle0' });
  const r = await page.evaluate(() => {
    const doc = document.documentElement;
    const offenders = [...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > doc.clientWidth + 1).slice(0, 5).map((el) => el.tagName + '.' + String(el.className).slice(0, 60));
    return { scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth, offenders };
  });
  const ok = r.scrollWidth <= r.clientWidth;
  failed ||= !ok;
  console.log(`${w}px: scrollWidth ${r.scrollWidth} / ${r.clientWidth} ${ok ? 'OK' : 'OVERFLOW ' + JSON.stringify(r.offenders)}`);
  if (shots) await page.screenshot({ path: `${shots}/page-${w}.png`, fullPage: true });
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
