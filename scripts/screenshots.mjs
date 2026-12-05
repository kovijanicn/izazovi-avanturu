// Snimci ekrana za art direktora.
// Upotreba: BASE_URL=http://localhost:3000 node scripts/screenshots.mjs
// Dev server mora da radi. Rezultat: screenshots/<ekran>-<tema>-<uređaj>.png (obe teme; THEMES=light za jednu).
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createRequire } from "node:module";

// require() (ne import) da bi radio i globalno instaliran Playwright (NODE_PATH).
const { chromium } = createRequire(import.meta.url)("playwright");

const BASE_URL = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "screenshots");

const viewports = [
  { name: "mobile", width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { name: "desktop", width: 1440, height: 900, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
];

const themes = (process.env.THEMES || "light,dark").split(",");

async function settle(page) {
  await page.waitForLoadState("networkidle").catch(() => {});
  // Sačekaj da se učitaju slike i završe animacije.
  await page
    .evaluate(() =>
      Promise.all(
        Array.from(document.images)
          .filter((img) => !img.complete)
          .map((img) => new Promise((r) => img.addEventListener("load", r, { once: true }) || setTimeout(r, 4000))),
      ),
    )
    .catch(() => {});
  await page.waitForTimeout(900);
}

/** Otvori stranicu; ako dev server vrati prolaznu grešku (HMR), pokušaj ponovo. */
async function gotoReady(page, url, selector) {
  for (let attempt = 0; attempt < 3; attempt++) {
    // Prethodna navigacija (npr. router.replace) može da prekine ovu: tada samo pokušaj ponovo.
    const loaded = await page
      .goto(url, { waitUntil: "domcontentloaded" })
      .then(() => true)
      .catch(() => false);
    if (!loaded) continue;
    const ok = await page
      .waitForSelector(selector, { timeout: 10000 })
      .then(() => true)
      .catch(() => false);
    if (ok) break;
  }
  await settle(page);
}

async function firstTripHref(page) {
  return page.evaluate(() => document.querySelector('a[href^="/trip/"]')?.getAttribute("href") ?? null);
}

async function shot(page, files, name, opts = {}) {
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file, ...opts });
  files.push(file);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();
  const files = [];

  try {
    for (const theme of themes) {
      for (const vp of viewports) {
        const { name: vpName, ...options } = vp;
        const tag = (screen) => `${screen}-${theme}-${vpName}`;
        // Tema prati podešavanje uređaja (colorScheme), kao kod posetioca koji još nije kliknuo prekidač.
        const context = await browser.newContext({
          viewport: { width: options.width, height: options.height },
          deviceScaleFactor: options.deviceScaleFactor,
          isMobile: options.isMobile,
          hasTouch: options.hasTouch,
          colorScheme: theme,
          locale: "sr-RS",
        });
        const page = await context.newPage();

        // Početna
        await gotoReady(page, `${BASE_URL}/`, '[aria-roledescription="carousel"]');
        await shot(page, files, tag("home"));

        const tripHref = await firstTripHref(page);

        // Početna posle jednog poteza (strelica desno; na mobilnom prevlačenje).
        if (options.hasTouch) {
          const region = page.locator('[aria-roledescription="carousel"]');
          const box = await region.boundingBox();
          if (box) {
            const y = box.y + box.height / 2;
            await page.mouse.move(box.x + box.width * 0.8, y);
            await page.mouse.down();
            for (let i = 1; i <= 12; i++) await page.mouse.move(box.x + box.width * (0.8 - i * 0.05), y);
            await page.mouse.up();
          }
        } else {
          await page.keyboard.press("ArrowRight");
        }
        await page.waitForTimeout(1200);
        await shot(page, files, tag("home-swiped"));

        if (tripHref) {
          // Stranica putovanja (prvi ekran i cela stranica)
          await gotoReady(page, `${BASE_URL}${tripHref}`, "main h1");
          await shot(page, files, tag("trip"));
          await shot(page, files, tag("trip-full"), { fullPage: true });

          // Sredina stranice: traka sa cenom preko sadržaja
          await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
          await page.waitForTimeout(400);
          await shot(page, files, tag("trip-scrolled"));
          await page.evaluate(() => window.scrollTo(0, 0));

          // Sheet za kupovinu
          const sheetReady = '[role="dialog"] input[type="email"], [role="dialog"] button:has-text("Nastavi na plaćanje")';
          for (let attempt = 0; attempt < 3; attempt++) {
            await page.locator("button", { hasText: "Kupi blueprint" }).locator("visible=true").first().click();
            const ok = await page
              .waitForSelector(sheetReady, { timeout: 8000 })
              .then(() => true)
              .catch(() => false);
            if (ok) break;
            await page.keyboard.press("Escape");
          }
          await page.waitForTimeout(700);
          await shot(page, files, tag("checkout"));
        }

        // Stranice bez prijave: prijava, pravne, 404.
        await gotoReady(page, `${BASE_URL}/login`, "main h1");
        await shot(page, files, tag("login"));
        await gotoReady(page, `${BASE_URL}/povracaj`, "main h1");
        await shot(page, files, tag("legal"));
        await gotoReady(page, `${BASE_URL}/nema-ove-stranice`, "main h1");
        await shot(page, files, tag("404"));

        // Nalog (prijavljen demo korisnik, bez kupovina)
        await page.request.post(`${BASE_URL}/api/dev-login`, { data: { email: "ti@primer.rs" } }).catch(() => {});
        await gotoReady(page, `${BASE_URL}/account`, "main h1");
        await page.waitForTimeout(600);
        await shot(page, files, tag("account"));

        // Materijali: bez kupovine (403), pa demo kupovina i svi delovi.
        const MAT = `${BASE_URL}/moja-putovanja/rosa-khutor`;
        await gotoReady(page, MAT, "main h1");
        await shot(page, files, tag("materials-403"));
        const res = await page.request.post(`${BASE_URL}/api/checkout`, { data: { slug: "rosa-khutor" } }).catch(() => null);
        const body = res && res.ok() ? await res.json() : null;
        if (body?.checkoutUrl) {
          await page.goto(body.checkoutUrl).catch(() => {});
          await page.waitForTimeout(1500);
        }
        await gotoReady(page, `${BASE_URL}/account`, "main h1");
        await page.waitForTimeout(600);
        await shot(page, files, tag("account-owned"));
        // Koraci: Pre puta, dan 3, cela ruta (svaki korak ima svoj URL); na telefonu i sheet „Svi koraci".
        for (const [t, url] of [["priprema", `${MAT}/priprema`], ["dan-3", `${MAT}/dan/3`], ["ruta", `${MAT}/ruta`]]) {
          await gotoReady(page, url, "main h1");
          await shot(page, files, tag(`materials-${t}`));
        }
        if (options.isMobile) {
          await page.getByRole("button", { name: /Svi koraci/ }).click().catch(() => {});
          await page.waitForTimeout(700);
          await shot(page, files, tag("materials-steps"));
        }

        // Admin (u demo režimu svaki prijavljen korisnik)
        await gotoReady(page, `${BASE_URL}/admin`, "main h1");
        await shot(page, files, tag("admin"));

        await context.close();
      }
    }
  } finally {
    await browser.close();
  }

  for (const f of files) console.log(path.relative(process.cwd(), f));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
