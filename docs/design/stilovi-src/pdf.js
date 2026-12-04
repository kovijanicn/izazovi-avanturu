// Pravi PDF: okvire ekrana (3D, blur, clip-path) rasterizuje u 3x, ostatak strane ostaje vektorski tekst.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
(async () => {
  const out = process.argv[2] || path.join(__dirname, '../stilovi.pdf');
  const rdir = path.join(__dirname, '../rast');
  fs.mkdirSync(rdir, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1123, height: 794 }, deviceScaleFactor: 3 });
  await p.goto('file://' + path.join(__dirname, 'stilovi.html'));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  const els = await p.$$('.phw, .frw, .rast');
  let i = 0;
  for (const el of els) {
    const f = path.join(rdir, `r${String(i).padStart(3, '0')}.jpg`);
    await el.screenshot({ path: f, type: 'jpeg', quality: 86 });
    await el.evaluate((e, src) => e.setAttribute('data-r', src), 'file://' + f);
    i++;
  }
  await p.evaluate(() => document.querySelectorAll('[data-r]').forEach((e) => {
    const w = e.offsetWidth, h = e.offsetHeight;
    e.innerHTML = `<img src="${e.getAttribute('data-r')}" style="width:${w}px;height:${h}px;display:block">`;
    e.style.padding = '0'; e.style.background = 'none';
  }));
  await p.evaluate(() => Promise.all([...document.images].map((im) => (im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; })))));
  await p.pdf({ path: out, printBackground: true, preferCSSPageSize: true });
  console.log('rasterized', i, 'frames ->', out, (fs.statSync(out).size / 1e6).toFixed(1) + ' MB');
  await b.close();
})();
