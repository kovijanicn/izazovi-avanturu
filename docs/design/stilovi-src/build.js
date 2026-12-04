const fs = require('fs');
const path = require('path');
const C = require('./common');
const { ic, phone, frame, contrast, nb } = C;
const A = require('./a'), B = require('./b'), Cc = require('./c');
const X = require('./extra');

const LAT = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
const ff = (fam, base, w) => ['', '-ext'].map((x) =>
  `@font-face{font-family:'${fam}';font-style:normal;font-display:block;font-weight:${w};src:url('fonts/${base.replace('{x}', x)}') format('woff2');unicode-range:${x ? EXT : LAT}}`).join('\n');
const fonts = [
  ff('Geist', 'geist-latin{x}-wght-normal.woff2', '100 900'),
  ff('Onest', 'onest-latin{x}-wght-normal.woff2', '100 900'),
  ff('Source Serif 4', 'source-serif-4-latin{x}-wght-normal.woff2', '200 900'),
  ...[400, 500, 600].map((w) => ff('IBM Plex Sans', `ibm-plex-sans-latin{x}-${w}-normal.woff2`, w)),
  ...[400, 500].map((w) => ff('IBM Plex Mono', `ibm-plex-mono-latin{x}-${w}-normal.woff2`, w)),
].join('\n');

const deckCss = `
@page{size:297mm 210mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html{background:#777}
body{-webkit-font-smoothing:antialiased;text-rendering:geometricPrecision}
img{display:block}
s{text-decoration-thickness:1px}
.num{font-variant-numeric:tabular-nums}
h1,h2,h3,h4{text-wrap:balance;font-weight:inherit}
.pg{--pbg:#fff;--c1:#1D1D1F;--c2:#6E6E73;--rule:#D2D2D7;width:297mm;height:210mm;position:relative;overflow:hidden;break-after:page;background:var(--pbg);color:var(--c1);
 padding:40px 48px 0;font-family:Geist;font-size:14px;line-height:1.43;letter-spacing:-.01em}
.pg.grey{--pbg:#F5F5F7}
.pg.dark{--pbg:#0A0A0B;--c1:#F5F5F7;--c2:#A1A1A6;--rule:#2C2C2E}
.pg.black{--pbg:#000;--c1:#F5F5F7;--c2:#A1A1A6;--rule:#2C2C2E}
.pg.paper{--pbg:#E9E4D8;--c1:#22211E;--c2:#6B665C;--rule:#CFC6B4}
.pg.paperl{--pbg:#F4F1EA;--c1:#22211E;--c2:#6B665C;--rule:#D9D2C3}
.hd{display:flex;justify-content:space-between;font-size:12px;line-height:16px;color:var(--c2);letter-spacing:0}
.hd b{color:var(--c1);font-weight:600}
.pt{font-size:28px;line-height:34px;font-weight:600;letter-spacing:-.022em;margin-top:8px;text-wrap:balance}
.pl{font-size:14px;color:var(--c2);max-width:640px;margin-top:4px}
.ft{position:absolute;left:48px;right:48px;bottom:20px;display:flex;justify-content:space-between;font-size:12px;line-height:16px;color:var(--c2);border-top:1px solid var(--rule);padding-top:8px;letter-spacing:0}
.ft b{color:var(--c1);font-weight:600}
figure{margin:0}
.phw,.frw{position:relative;overflow:hidden}
.dev{position:absolute;left:0;top:0;width:408px;height:862px;transform-origin:0 0;border-radius:58px;background:#141416;padding:9px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
.pg.black .dev,.pg.dark .dev{background:#2A2A2D}
.scrn{position:relative;width:390px;height:844px;border-radius:49px;overflow:hidden}
.island{position:absolute;top:11px;left:50%;margin-left:-62px;width:124px;height:36px;border-radius:18px;background:#000;z-index:60}
.homei{position:absolute;bottom:8px;left:50%;margin-left:-67px;width:134px;height:5px;border-radius:3px;z-index:60}
.sbar{position:absolute;top:0;left:0;right:0;height:54px;display:flex;justify-content:space-between;align-items:center;padding:4px 30px 0 44px;z-index:59;font-family:Geist;font-weight:600;font-size:17px;letter-spacing:-.02em}
.sbi{display:flex;gap:6px;align-items:center}
.frd{position:absolute;left:0;top:0;transform-origin:0 0}
.frw{box-shadow:0 0 0 1px var(--rule)}
figcaption{margin-top:12px;font-size:12px;line-height:16px;color:var(--c2);letter-spacing:0}
figcaption b{display:block;font-size:14px;line-height:20px;color:var(--c1);font-weight:600;letter-spacing:-.01em}
.prow{display:flex;gap:24px;align-items:flex-start;margin-top:24px}
.notes{width:184px;flex:none;font-size:12px;line-height:16px;color:var(--c2);letter-spacing:0}
.notes h4{font-size:12px;color:var(--c1);font-weight:600;margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid var(--rule)}
.notes li{list-style:none;margin-bottom:16px;padding-left:24px;position:relative}
.notes li i{position:absolute;left:0;top:0;font-style:normal;color:var(--c1);font-weight:600}
.notes li b{display:block;color:var(--c1);font-weight:600;margin-bottom:2px}
.lab{font-size:12px;line-height:16px;color:var(--c2);letter-spacing:0;padding-bottom:8px;margin-bottom:16px;border-bottom:1px solid var(--rule)}
/* stilski list */
.sh-name{margin-top:16px;display:flex;align-items:flex-end;justify-content:space-between;gap:40px}
.sh-mood{font-size:14px;color:var(--c2);width:483px;flex:none;padding-bottom:4px}
.sheet{display:grid;grid-template-columns:224px 416px 307px;gap:40px;margin-top:24px}
.sw{display:flex;flex-direction:column;gap:8px}
.sw>div{display:flex;gap:12px;align-items:center}
.sw .chip{width:40px;height:40px;flex:none;border-radius:6px;box-shadow:inset 0 0 0 1px rgba(128,128,128,.3)}
.sw .meta{font-size:12px;line-height:16px;color:var(--c2);letter-spacing:0}
.sw .meta b{color:var(--c1);font-weight:600;display:block}
.tok{margin-top:24px}.lab+.sw{margin-top:0}
.sp{display:flex;align-items:flex-end;gap:8px}
.sp div{background:var(--c1);opacity:.85;width:8px}
.sp span{font-size:12px;color:var(--c2);display:block;margin-top:4px}
.spc{display:flex;gap:12px;align-items:flex-end}
.spc>div{text-align:center;font-size:12px;color:var(--c2)}
.rad{display:flex;gap:16px;margin-top:16px}
.rad>div{font-size:12px;color:var(--c2);line-height:16px}
.rad i{display:block;width:48px;height:32px;border:1.5px solid var(--c1);border-right:0;border-bottom:0;margin-bottom:8px}
.ts{display:grid;grid-template-columns:64px 1fr;column-gap:16px;row-gap:12px;align-items:baseline}
.ts .m{font-size:12px;line-height:16px;color:var(--c2);letter-spacing:0}
.ts .m b{color:var(--c1);font-weight:600;display:block}
.ics{display:flex;flex-wrap:wrap;gap:12px 22px;color:var(--c1)}
.cmp>div{margin-bottom:16px}.cmp .lab{margin-bottom:12px}
.stack{display:flex;flex-direction:column;gap:8px;align-items:flex-start}
.hrow{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
`;

function page(cls, kickL, kickR, title, body, n, lead = '') {
  return `<section class="pg ${cls}">
  <div class="hd"><span>${kickL}</span><span>${kickR}</span></div>
  ${title ? `<h2 class="pt">${title}</h2>` : ''}${lead ? `<p class="pl">${lead}</p>` : ''}
  ${body}
  <div class="ft"><span><b>Izazovi avanturu</b> · Stilski pravci · v1 · 4.${nb}12.${nb}2026.</span><span class="num">${String(n).padStart(2, '0')}</span></div>
  </section>`;
}

function notes(items) {
  return `<aside class="notes"><h4>Odluke na ovoj strani</h4><ol>${items.map((t, i) => `<li><i>${i + 1}</i><b>${t[0]}</b>${t[1]}</li>`).join('')}</ol></aside>`;
}

function sheetPage(S, n) {
  const sw = S.colors.map((c) => `<div><div class="chip" style="background:${c.hex}"></div><div class="meta"><b>${c.role}</b>${c.hex} · ${c.on ? `${contrast(c.hex, c.on)}:1 ${c.onLabel}` : c.note || ''}</div></div>`).join('');
  const ts = S.scale.map((t) => `<div class="m"><b>${t.px}</b>${t.spec}</div><div class="${S.cls}" style="background:transparent">${t.html}</div>`).join('');
  const sp = [8, 16, 24, 32, 48, 64].map((v) => `<div><div style="width:8px;height:${v}px;background:var(--c1);opacity:.8;margin:0 auto"></div><span style="display:block;margin-top:4px">${v}</span></div>`).join('');
  const body = `
  <div class="sh-name"><div class="${S.cls}" style="background:transparent">${S.titleHtml}</div><p class="sh-mood">${S.mood}</p></div>
  <div class="sheet">
    <div>
      <div class="lab">Paleta · kontrast po WCAG 2.2</div>
      <div class="sw">${sw}</div>
      <div class="tok"><div class="lab">Razmaci (mreža 8${nb}px) i radijusi</div>
        <div class="spc">${sp}</div>
        <div class="rad">${S.radii.map((r) => `<div><i style="border-top-left-radius:${Math.min(r[0], 40)}px"></i><b style="color:var(--c1);font-weight:600">${r[1]}</b><br>${r[2]}</div>`).join('')}</div>
      </div>
    </div>
    <div>
      <div class="lab">${S.fontLabel}</div>
      <div class="ts">${ts}</div>
      <div class="lab" style="margin-top:24px">Ikonice · ručno crtane, potez 1,5${nb}px, mreža 24${nb}px</div>
      <div class="ics">${['altitude', 'temp', 'snow', 'distance', 'days', 'countries', 'budget', 'pin', 'map', 'video', 'gondola', 'bed', 'food', 'ticket', 'user', 'lock', 'download', 'share'].map((k) => ic(k, 24)).join('')}</div>
    </div>
    <div class="cmp ${S.cls}" style="background:transparent">${S.components()}</div>
  </div>`;
  return page(S.pageSheet, `<b>${S.key} · ${S.name}</b>`, 'Stilski list', '', body, n);
}

function stylePages(S, start) {
  const out = [];
  let n = start;
  out.push(sheetPage(S, n++));
  const sc = S.screens;
  // Sada: telefon
  out.push(page(S.pageScreens, `<b>${S.key} · ${S.name}</b>`, 'Sada · telefon 390 × 844', 'Početna, putovanje, kupovina', `
   <div class="prow">${notes(S.notes.now)}
     ${phone(sc.home(), { s: 0.63, ...S.ph.home, label: 'Početna · vrteška', note: S.cap.home })}
     ${phone(sc.trip(), { s: 0.63, ...S.ph.trip, label: 'Stranica putovanja', note: S.cap.trip })}
     ${phone(sc.checkout(), { s: 0.63, ...S.ph.checkout, label: 'Kupovina · samo email', note: S.cap.checkout })}
   </div>`, n++));
  // Sada: desktop
  out.push(page(S.pageScreens, `<b>${S.key} · ${S.name}</b>`, 'Sada · desktop 1440 × 900', 'Početna na velikom ekranu', `
   <div class="prow">${frame(sc.desktop(), { w: 1440, h: 900, s: 0.6, radius: 8, label: S.cap.deskLabel || 'Desktop početna · 5 kartica', note: S.cap.desktop })}
   ${notes(S.notes.desk).replace('class="notes"', 'class="notes" style="width:139px"')}</div>`, n++));
  // Sada: nalog, uspeh, email
  out.push(page(S.pageScreens, `<b>${S.key} · ${S.name}</b>`, 'Sada · posle kupovine', 'Uspeh, moja putovanja, email potvrde', `
   <div class="prow">
     ${phone(sc.success(), { s: 0.63, ...S.ph.success, label: 'Uplata uspela', note: S.cap.success })}
     ${phone(sc.account(), { s: 0.63, ...S.ph.account, label: 'Moja putovanja', note: S.cap.account })}
     ${frame(sc.email(), { w: 600, h: 860, s: 0.617, radius: 6, label: 'Email potvrde · 600 px', note: S.cap.email })}
   </div>`, n++));
  // Kasnije
  out.push(page(S.pageScreens, `<b>${S.key} · ${S.name}</b>`, 'Kasnije · platforma sa materijalima', 'Dan po dan, mapa rute, video lekcija', `
   <div class="prow">
     ${phone(sc.day(), { s: 0.61, ...S.ph.day, label: 'Dan po dan · dan 3 od 8', note: S.cap.day })}
     ${phone(sc.map(), { s: 0.61, ...S.ph.map, label: 'Mapa rute', note: S.cap.map })}
     ${phone(sc.video(), { s: 0.61, ...S.ph.video, label: 'Video lekcija', note: S.cap.video })}
     <div class="tiles">${['empty', 'loading', 'error', 'nf'].map((k) => frame(sc.states[k](), { w: 390, h: 236, s: 0.5, radius: 10, label: S.cap.states[k] })).join('')}</div>
   </div>`, n++));
  return { html: out.join('\n'), next: n };
}

const tileCss = `.tiles{display:flex;flex-direction:column;gap:12px;width:195px;flex:none}.tiles figcaption{margin-top:4px}.tiles figcaption b{font-size:12px;line-height:16px}`;

function build() {
  let n = 1;
  const pages = [];
  pages.push(X.cover(page, phone, [A, B, Cc], n++));
  pages.push(X.vibe(page, frame, n++));
  for (const S of [A, B, Cc]) {
    const r = stylePages(S, n);
    pages.push(r.html);
    n = r.next;
  }
  pages.push(X.compare(page, n++));
  pages.push(X.recommend(page, phone, n++));
  pages.push(X.inventory(page, n++));
  const html = `<!doctype html><html lang="sr-Latn"><head><meta charset="utf-8"><title>Izazovi avanturu · Stilski pravci</title>
<style>${fonts}\n${deckCss}\n${tileCss}\n${A.css}\n${B.css}\n${Cc.css}\n${X.css}</style></head><body>${pages.join('\n')}</body></html>`;
  fs.writeFileSync(path.join(__dirname, 'stilovi.html'), html);
  console.log('pages', n - 1, 'bytes', html.length);
}
build();
