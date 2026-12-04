const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
(async () => {
  const only = process.argv[2] ? process.argv[2].split(',').map(Number) : null;
  const pdf = process.argv.includes('--pdf');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1123, height: 794 }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.join(__dirname, 'stilovi.html'));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  const fams = await p.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family + ' ' + f.weight + ' ' + f.unicodeRange.slice(0,10)));
  console.log('loaded fonts:', [...new Set(fams)].join(' | '));
  fs.mkdirSync(path.join(__dirname, '../png'), { recursive: true });
  const pages = await p.$$('section.pg');
  for (let i = 0; i < pages.length; i++) {
    if (only && !only.includes(i + 1)) continue;
    await pages[i].screenshot({ path: path.join(__dirname, `../png/p${String(i + 1).padStart(2, '0')}.png`) });
  }
  // overflow check
  const ov = await p.evaluate(() => [...document.querySelectorAll('section.pg')].map((s, i) => { const r = s.getBoundingClientRect(); const bad = [...s.querySelectorAll('figure, .ft, .sheet, .row')].filter(e => { const q = e.getBoundingClientRect(); return q.right > r.right - 40 || q.bottom > r.bottom - 8; }).map(e => e.className + ':' + Math.round(e.getBoundingClientRect().right - r.left) + 'x' + Math.round(e.getBoundingClientRect().bottom - r.top)); return bad.length ? (i + 1) + ' ' + bad.join(',') : null; }).filter(Boolean));
  console.log('overflow:', ov);
  if (pdf) await p.pdf({ path: path.join(__dirname, '../stilovi.pdf'), printBackground: true, preferCSSPageSize: true });
  await b.close();
})();
