const { nb, eur, trips, R, img, ic, topo } = require('./common');

const css = `
.sC{font-family:'IBM Plex Sans';color:#22211E;background:#F4F1EA;font-size:17px;line-height:1.5;position:relative}
.sC.scr{width:390px;height:844px;overflow:hidden}
.sC .t1{font-family:'Source Serif 4';font-size:40px;line-height:1.1;font-weight:600;letter-spacing:-.01em}
.sC .t2{font-family:'Source Serif 4';font-size:28px;line-height:1.14;font-weight:600;letter-spacing:-.01em}
.sC .t3{font-family:'Source Serif 4';font-size:20px;line-height:1.25;font-weight:600}
.sC .t4{font-size:17px;line-height:1.5}
.sC .t5{font-size:14px;line-height:1.43}
.sC .mn{font-family:'IBM Plex Mono';font-size:12px;line-height:16px;letter-spacing:.06em;text-transform:uppercase;font-weight:400}
.sC .d1{font-family:'Source Serif 4';font-size:64px;line-height:1.05;font-weight:600;letter-spacing:-.01em}
.sC .d3{font-family:'Source Serif 4';font-size:24px;line-height:1.25;font-weight:600}
.sC .sec{color:#6B665C}
.sC .sb{font-weight:600}.sC .md{font-weight:500}
.sC .fig{font-family:'IBM Plex Sans';font-weight:600}
.sC .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:48px;padding:0 20px;border-radius:4px;font-size:17px;font-weight:500;white-space:nowrap}
.sC .btn.p{background:#9A3B1E;color:#fff}
.sC .btn.s{box-shadow:inset 0 0 0 1px #22211E;color:#22211E}
.sC .btn.t{padding:0;height:auto;color:#22211E;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}
.sC .btn.sm{height:36px;padding:0 12px;font-size:14px}
.sC .btn.lg{height:52px;width:100%}
.sC .ib{width:44px;height:44px;display:flex;align-items:center;justify-content:center}
.sC .fl{margin-bottom:8px;color:#6B665C}
.sC .inp{height:48px;border-radius:4px;box-shadow:inset 0 0 0 1px #A79F8E;background:#FBF9F4;padding:0 14px;display:flex;align-items:center;font-size:17px;width:100%}
.sC .inp .ph{color:#8A8478}
.sC .inp.f{box-shadow:inset 0 0 0 2px #22211E}
.sC .inp.e{box-shadow:inset 0 0 0 2px #B3261E}
.sC .err{color:#B3261E;font-size:14px;margin-top:8px;display:flex;gap:6px;align-items:center}
.sC .caret{display:inline-block;width:2px;height:22px;background:#22211E;margin-left:1px}
.sC .tag{display:inline-flex;gap:8px;align-items:center;height:32px;padding:0 10px;border-radius:4px;box-shadow:inset 0 0 0 1px #D9D2C3}
.sC .rule{border-top:1px solid #D9D2C3}
.sC .row{display:flex;align-items:center;justify-content:space-between}
.sC .ld{display:flex;align-items:baseline}
.sC .ld i{flex:1;border-bottom:1px dotted #8A8478;margin:0 8px;transform:translateY(-4px)}
.sC .card{background:#FBF9F4;border-radius:6px;box-shadow:inset 0 0 0 1px #D9D2C3;overflow:hidden;position:relative}
.sC .ch{display:flex;justify-content:space-between;padding:10px 14px;border-bottom:1px solid #D9D2C3}
.sC .ph{position:relative;overflow:hidden}
.sC .ph>img{width:100%;height:100%;object-fit:cover;filter:sepia(.55) saturate(.7) contrast(.92) brightness(1.04)}
.sC .ph>svg{position:absolute;inset:0}
.sC .dt{display:grid;grid-template-columns:1fr 1fr}
.sC .dt>div{padding:8px 0;border-top:1px solid #D9D2C3}
.sC .dt>div:nth-child(2n){padding-left:16px;border-left:1px solid #D9D2C3}
.sC .num{font-variant-numeric:tabular-nums}
.sC .pin{width:26px;height:26px;border-radius:13px;background:#22211E;color:#F4F1EA;font-family:'IBM Plex Mono';font-size:12px;display:flex;align-items:center;justify-content:center;flex:none}
.sC .pin.o{background:#F4F1EA;color:#22211E;box-shadow:inset 0 0 0 1px #22211E}
.sC .skel{background:#E6E0D3;border-radius:4px}
`;
const RUST = '#9A3B1E';

// Ruta preko fotografije: topografske linije + ruta sa stanicama
function routeOver(w, h, { n = 4, seed = 1, cx = 0.62, cy = 0.5, contours = 8, op = 0.32, pts = null, labels = true } = {}) {
  const P = pts || [[0.12, 0.78], [0.32, 0.58], [0.55, 0.62], [0.72, 0.38], [0.88, 0.22]].slice(0, n + 1);
  const xy = P.map(([a, b]) => [a * w, b * h]);
  let d = `M${xy[0][0]} ${xy[0][1]}`;
  for (let i = 1; i < xy.length; i++) {
    const [x0, y0] = xy[i - 1], [x1, y1] = xy[i];
    d += ` C${x0 + (x1 - x0) * 0.5} ${y0 - 18},${x1 - (x1 - x0) * 0.4} ${y1 + 14},${x1} ${y1}`;
  }
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${topo(w, h, { cx, cy, n: contours, R: 0.7, seed, stroke: '#F4F1EA', op })}
   <path d="${d}" fill="none" stroke="${RUST}" stroke-width="2.5" stroke-linecap="round"/>
   ${xy.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${labels ? 9 : 4}" fill="#F4F1EA" stroke="${RUST}" stroke-width="2"/>${labels ? `<text x="${x}" y="${y + 3.5}" text-anchor="middle" font-family="IBM Plex Mono" font-size="10" fill="${RUST}">${i + 1}</text>` : ''}`).join('')}</svg>`;
}
const photo = (src, w, h, o = {}) => `<div class="ph" style="width:${w}px;height:${h}px"><img src="${src}">${o.route === false ? '' : routeOver(w, h, o)}</div>`;

function fieldCard(t, { W = 302, ph = 236, x = 0, y = 0, tf = '', z = 1, data = true, idx = '01' } = {}) {
  const st = t.stats;
  return `<div class="card" style="position:absolute;left:${x}px;top:${y}px;width:${W}px;transform:${tf};z-index:${z}">
   <div class="ch mn"><span>Dan 01–${String(t.days).padStart(2, '0')}</span><span class="sec">${t.coord}</span></div>
   ${photo(img(t.slug), W, ph, { seed: t.days })}
   <div style="padding:16px 16px 8px">
     <p class="t2">${t.title}</p><p class="t5 sec">${t.region}, ${t.country}</p>
     ${data ? `<div class="dt" style="margin-top:12px">${st.map((s) => `<div><p class="mn sec">${s[2].replace(/,.*/, '')}</p><p class="t4 fig num">${s[1]}</p></div>`).join('')}</div>` : ''}
   </div></div>`;
}

const home = () => `<div class="sC scr"><div style="padding-top:54px">
  <div class="row" style="height:52px;padding:0 12px 0 24px"><span class="t3">Izazovi avanturu</span><span class="ib">${ic('user', 22)}</span></div>
  <div class="row mn" style="padding:8px 24px;border-top:1px solid #D9D2C3;border-bottom:1px solid #D9D2C3"><span>Terenski dnevnik</span><span class="sec">Ruta 01 / 05</span></div>
  <div style="position:relative;height:500px;margin-top:24px">
    ${fieldCard(trips[4], { x: 44, y: 12, tf: 'translateX(-290px) rotate(-2deg)', z: 1 })}
    ${fieldCard(trips[1], { x: 44, y: 12, tf: 'translateX(290px) rotate(2deg)', z: 1 })}
    ${fieldCard(R, { x: 44, y: 0, z: 3 })}
  </div>
  <div class="row" style="padding:0 24px;margin-top:24px"><span class="mn" style="display:flex;gap:8px;align-items:center">${ic('arrowL', 18)} 01 / 05 ${ic('arrowR', 18)}</span><span class="mn sec">Prevuci</span></div>
  <div class="row" style="margin:16px 24px 0;padding-top:16px;border-top:1px solid #D9D2C3">
    <div><p><span class="t3 fig num" style="font-family:'IBM Plex Sans'">${eur(29)}</span> <s class="t5 sec num">${eur(49)}</s></p><p class="mn sec">Do 03.01.</p></div>
    <span class="btn p">Otvori rutu ${ic('arrowR', 18)}</span>
  </div>
</div></div>`;

const trip = () => `<div class="sC scr"><div style="padding-top:54px">
  <div class="row" style="height:48px;padding:0 12px"><span class="ib">${ic('arrowL', 22)}</span><span class="mn">Ruta 01 / 05</span><span class="ib">${ic('share', 20)}</span></div>
  ${photo(img(R.slug, 'gallery-1'), 390, 176, { seed: 3 })}
  <div style="padding:16px 24px 0">
    <p class="mn sec">${R.region} · ${R.country} · ${R.days}${nb}dana · ${R.coord}</p>
    <h1 class="t1" style="margin-top:4px">${R.title}</h1>
  </div>
  <div style="padding:16px 24px 0">
    <p class="mn" style="padding-bottom:8px;border-bottom:1px solid #22211E">Agencija ili sam</p>
    <div class="ld t5" style="padding-top:8px"><span class="sec">Agencija, 8${nb}dana</span><i></i><span class="num">${eur(2400)}</span></div>
    <div class="ld t5" style="padding-top:4px"><span class="sec">Sam, sa blueprintom</span><i></i><span class="num">${eur(549)}</span></div>
    <div class="ld t4 fig" style="padding-top:4px"><span>Ostaje ti</span><i></i><span class="num">${eur(1851)}</span></div>
  </div>
  <div style="padding:16px 24px 0">
    <p class="mn" style="padding-bottom:8px;border-bottom:1px solid #22211E">Dan po dan</p>
    ${[['01', 'Soči → Estosadok', 'Voz Lastočka, 40 min'], ['02', 'Rosa Khutor', 'Ceo dan na stazama']].map((d, i) => `
    <div style="display:flex;gap:12px;padding:8px 0;border-bottom:1px solid #D9D2C3"><span class="mn" style="width:20px;padding-top:2px">${d[0]}</span><div><p class="t5 sb">${d[1]}</p><p class="t5 sec">${d[2]}</p></div></div>`).join('')}
  </div>
  <div style="padding:16px 24px 0"><p class="mn" style="padding-bottom:8px;border-bottom:1px solid #22211E">Šta dobijaš</p>
  ${R.includes.slice(0, 2).map((t, i) => `<div style="display:flex;gap:12px;padding:8px 0;border-bottom:1px solid #D9D2C3" class="t5"><span class="mn" style="width:20px;padding-top:2px">0${i + 1}</span>${t}</div>`).join('')}</div>
  <div class="row" style="position:absolute;left:0;right:0;bottom:0;height:112px;padding:0 24px 34px;background:#F4F1EA;border-top:1px solid #22211E">
    <div><p><span class="fig num" style="font-size:20px">${eur(29)}</span> <s class="t5 sec num">${eur(49)}</s></p><p class="mn sec">Blueprint · PDF + mape</p></div>
    <span class="btn p">Kupi blueprint</span></div>
</div></div>`;

const checkout = () => `<div class="sC scr" style="background:#E2DCCE"><div style="padding-top:54px">
  <div class="row" style="height:48px;padding:0 12px 0 24px"><span class="mn">Kupovina</span><span class="ib">${ic('close', 22)}</span></div>
  <div class="card" style="margin:8px 16px 0;padding:20px 20px 24px;border-radius:4px;background:#FBF9F4">
    <div class="row mn sec"><span>Porudžbina</span><span>04.12.2026</span></div>
    <p class="t2" style="margin-top:16px">${R.title}</p>
    <p class="t5 sec">Blueprint · ${R.days}${nb}dana · ${R.coord}</p>
    <div style="margin-top:16px;padding-top:8px;border-top:1px dashed #A79F8E" class="mn">
      <div class="ld" style="padding:4px 0"><span>Blueprint</span><i></i><span>49,00${nb}€</span></div>
      <div class="ld" style="padding:4px 0"><span>Akcija do 03.01.</span><i></i><span>−20,00${nb}€</span></div>
    </div>
    <div class="ld" style="margin-top:8px;padding-top:8px;border-top:1px solid #22211E"><span class="mn">Ukupno</span><i style="border:0"></i><span class="fig num" style="font-size:20px">29,00${nb}€</span></div>
    <div style="margin-top:24px"><p class="mn fl">Email za pristup</p><div class="inp f">ti@primer.rs<span class="caret"></span></div>
    <p class="t5 sec" style="margin-top:8px">Link za pristup stiže na ovaj email. Bez naloga, bez lozinke.</p></div>
    <span class="btn p lg" style="margin-top:20px">Nastavi na plaćanje</span>
  </div>
  <p class="mn sec" style="margin-top:16px;text-align:center;display:flex;gap:8px;justify-content:center;align-items:center">${ic('lock', 16)} Kartica · Lemon Squeezy</p>
  <p class="t5 sec" style="margin-top:24px;text-align:center">Uslovi kupovine · Povraćaj · Privatnost</p>
</div></div>`;

const desktop = () => `<div class="sC" style="width:1440px;height:900px;overflow:hidden">
  <svg width="1440" height="900" style="position:absolute;inset:0">${topo(1440, 900, { cx: 0.72, cy: 0.55, n: 14, R: 0.75, seed: 4, stroke: '#D9D2C3', op: 0.9 })}</svg>
  <div class="row" style="position:relative;height:72px;padding:0 80px;border-bottom:1px solid #D9D2C3;background:#F4F1EA">
    <span class="d3">Izazovi avanturu</span><span class="t5" style="display:flex;gap:40px"><span class="sb">Putovanja</span><span>Kako radi</span><span>Pitanja</span></span><span style="display:flex;gap:8px;align-items:center" class="t5">${ic('user', 20)} Moja putovanja</span></div>
  <div style="position:relative;display:flex;padding:0 80px">
    <div style="width:520px;padding-top:88px">
      <p class="mn">Ruta 01 / 05 · ${R.coord}</p>
      <h1 class="d1" style="margin-top:16px">${R.title}</h1>
      <p class="t4" style="margin-top:16px;max-width:440px">${R.summary}</p>
      <div class="dt" style="margin-top:32px;max-width:440px">${R.stats.map((s) => `<div><p class="mn sec">${s[2].replace(/,.*/, '')}</p><p class="t4 fig num">${s[1]}</p></div>`).join('')}</div>
      <div class="row" style="margin-top:32px;max-width:440px;padding-top:24px;border-top:1px solid #22211E">
        <div><p><span class="fig num" style="font-size:24px">${eur(29)}</span> <s class="t5 sec num">${eur(49)}</s></p><p class="mn sec">Agencija: ${eur(2400)} · Sam: ${eur(549)}</p></div>
        <span class="btn p">Otvori rutu ${ic('arrowR', 18)}</span></div>
      
    </div>
    <div style="position:relative;flex:1;height:640px">
      ${fieldCard(trips[2], { W: 420, ph: 300, x: 80, y: 64, tf: 'translateX(200px) rotate(3deg)', z: 1, data: false })}
      ${fieldCard(trips[1], { W: 420, ph: 300, x: 80, y: 56, tf: 'translateX(110px) rotate(1.5deg)', z: 2, data: false })}
      ${fieldCard(R, { W: 420, ph: 300, x: 80, y: 48, z: 3 })}
    </div>
  </div>
  <div style="position:absolute;left:80px;right:80px;bottom:40px;display:grid;grid-template-columns:repeat(5,1fr);border-top:1px solid #22211E;background:#F4F1EA">
    ${trips.map((t, i) => `<div style="padding:12px 16px 0 ${i ? 16 : 0}px;${i ? 'border-left:1px solid #D9D2C3' : ''}"><p class="mn ${i ? 'sec' : ''}">${String(i + 1).padStart(2, '0')} · ${t.days}${nb}dana</p><p class="t4 ${i ? '' : 'sb'}">${t.title}</p><p class="t5 sec num">od ${eur(t.sale ?? t.price)}</p></div>`).join('')}
  </div>
</div>`;

const success = () => `<div class="sC scr"><div style="padding:54px 24px 0">
  <div class="row" style="height:48px"><span class="mn">Potvrda</span><span class="ib" style="margin-right:-12px">${ic('close', 22)}</span></div>
  <p class="mn" style="margin-top:56px;display:inline-flex;gap:8px;align-items:center;padding:6px 10px;box-shadow:inset 0 0 0 1px #22211E;border-radius:4px">${ic('check', 16)} Plaćeno · 04.12.2026</p>
  <h2 class="t1" style="margin-top:24px">Srećan put.<br>Blueprint je tvoj.</h2>
  <p class="t4 sec" style="margin-top:16px">Link za pristup je otišao na <span style="color:#22211E">ti@primer.rs</span>. Ako ga nema za minut, pogledaj neželjenu poštu.</p>
  <div class="mn" style="margin-top:32px;border-top:1px solid #22211E;padding-top:8px">
    <div class="ld" style="padding:4px 0"><span>Rosa Khutor</span><i></i><span>29,00${nb}€</span></div>
    <div class="ld" style="padding:4px 0"><span class="sec">Porudžbina</span><i></i><span class="sec">IA-00417</span></div>
  </div>
  <span class="btn p lg" style="margin-top:40px">Otvori moja putovanja</span>
  <p style="text-align:center;margin-top:24px"><span class="btn t t4">Nazad na putovanja</span></p>
</div></div>`;

const account = () => `<div class="sC scr"><div style="padding-top:54px">
  <div class="row" style="height:52px;padding:0 12px 0 24px"><span class="t3">Izazovi avanturu</span><span class="ib">${ic('user', 22)}</span></div>
  <div style="padding:16px 24px 0">
    <h2 class="t2">Moja putovanja</h2><p class="mn sec" style="margin-top:4px">ti@primer.rs</p>
    ${[[R, '00417', '04.12.2026'], [trips[1], '00388', '28.11.2026']].map(([t, n, d], i) => `
    <div style="display:flex;gap:16px;padding:16px 0;border-top:1px solid ${i ? '#D9D2C3' : '#22211E'};margin-top:${i ? 0 : 24}px">
      <div style="flex:1"><p class="mn sec">Br. ${n} · ${d}</p><p class="t3" style="margin-top:4px">${t.title}</p><p class="t5 sec">${t.date.replace(/&nbsp;/g, ' ')}</p>
      <p class="t5" style="margin-top:8px;display:flex;gap:16px"><span class="btn t">Otvori</span><span class="sec">Materijali u pripremi</span></p></div>
      <div class="ph" style="width:88px;height:88px;border-radius:4px"><img src="${img(t.slug)}"></div>
    </div>`).join('')}
    <div style="margin-top:8px;padding:16px;background:#ECE7DC;border-radius:4px">
      <p class="t5 sb">Drugi uređaj?</p><p class="t5 sec">Upiši isti email i stiže novi link. Lozinka ne postoji.</p>
    </div>
    ${['Pošalji link ponovo', 'Računi', 'Odjavi se'].map((t) => `<div class="row t4" style="height:52px;border-bottom:1px solid #D9D2C3"><span>${t}</span>${ic('arrowR', 18, 'style="color:#8A8478"')}</div>`).join('')}
  </div>
</div></div>`;

const email = () => `<div class="sC" style="width:600px;height:860px;overflow:hidden;background:#ECE7DC">
  <div style="padding:16px 32px;border-bottom:1px solid #D9D2C3;background:#F4F1EA" class="t5"><p><span class="sec">Od:</span> Izazovi avanturu</p><p><span class="sec">Tema:</span> <span class="sb">Tvoj blueprint: Rosa Khutor</span></p></div>
  <div style="margin:24px 32px;background:#F4F1EA;border-radius:4px;box-shadow:inset 0 0 0 1px #D9D2C3;overflow:hidden">
    <div class="row mn" style="padding:16px 40px;border-bottom:1px solid #D9D2C3"><span>Izazovi avanturu</span><span class="sec">Br. 00417</span></div>
    <div style="padding:24px 40px 0">${photo(img(R.slug, 'gallery-1'), 456, 190, { seed: 5 })}</div>
    <div style="padding:24px 40px 32px">
      <h1 class="t1">Blueprint je tvoj.</h1>
      <p class="t4 sec" style="margin-top:12px">Dugme ispod otvara tvoja putovanja, bez lozinke. Link važi 24 sata; posle toga upiši email na sajtu i stiže novi.</p>
      <span class="btn p" style="margin-top:24px">Otvori moja putovanja</span>
      <div class="mn" style="margin-top:28px;border-top:1px solid #22211E;padding-top:8px">
        <div class="ld" style="padding:4px 0"><span>Blueprint · Rosa Khutor</span><i></i><span>49,00${nb}€</span></div>
        <div class="ld" style="padding:4px 0"><span>Akcija do 03.01.</span><i></i><span>−20,00${nb}€</span></div>
        <div class="ld" style="padding:8px 0 0;margin-top:4px;border-top:1px solid #D9D2C3"><span>Ukupno</span><i style="border:0"></i><span class="fig" style="font-size:17px;letter-spacing:0">29,00${nb}€</span></div>
      </div>
    </div>
  </div>
  <p class="mn sec" style="text-align:center">Pitanja? Odgovori na ovaj mejl.</p>
</div>`;

const day = () => `<div class="sC scr"><div style="padding-top:54px">
  <div class="row" style="height:48px;padding:0 12px"><span class="ib">${ic('arrowL', 22)}</span><span class="mn">Rosa Khutor · Dan 03 / 08</span><span class="ib">${ic('list', 22)}</span></div>
  <div style="display:flex;gap:4px;padding:0 24px">${Array.from({ length: 8 }, (_, i) => `<i style="flex:1;height:3px;background:${i < 3 ? '#22211E' : '#D9D2C3'}"></i>`).join('')}</div>
  <div style="position:relative;margin:28px 20px 0;height:640px">
    <div class="card" style="position:absolute;inset:0;transform:rotate(-2.5deg) translate(-4px,-6px)"></div>
    <div class="card" style="position:absolute;inset:0;transform:rotate(1.5deg) translate(4px,-4px)"></div>
    <div class="card" style="position:absolute;inset:0">
      <div class="ch mn"><span>Dan 03</span><span class="sec">43.68°N 40.27°E</span></div>
      <div style="padding:16px 16px 0">
        <h2 class="t2">Gazprom Laura</h2><p class="t5 sec">Utorak · skijanje ceo dan</p>
      </div>
      <div style="margin:12px 16px 0;height:112px;border-radius:4px;background:#EFEAE0;position:relative;overflow:hidden">
        <svg width="318" height="112" style="position:absolute;inset:0">${topo(318, 112, { cx: 0.7, cy: 0.3, n: 8, R: 0.6, seed: 7, stroke: '#B5AC99', op: 0.7 })}
         <path d="M28 84 C90 90 120 40 180 46 S260 30 290 26" fill="none" stroke="${RUST}" stroke-width="2.5" stroke-linecap="round"/>
         <circle cx="28" cy="84" r="5" fill="#FBF9F4" stroke="${RUST}" stroke-width="2"/><circle cx="290" cy="26" r="5" fill="${RUST}"/></svg>
        <p class="mn" style="position:absolute;left:12px;top:10px">Estosadok → Laura</p>
        <p class="mn sec" style="position:absolute;right:12px;bottom:10px">9${nb}km · autobus · 15${nb}min</p>
      </div>
      <div style="padding:16px 16px 0">
        <p class="mn" style="padding-bottom:6px;border-bottom:1px solid #22211E">Mesta</p>
        ${['Kabinska žičara, polazak 9:00', 'Plave staze na vrhu', 'Ručak na pola staze'].map((t, i) => `<div class="t5" style="display:flex;gap:12px;padding:7px 0;border-bottom:1px solid #D9D2C3"><span class="mn">0${i + 1}</span>${t}</div>`).join('')}
        <p class="mn" style="padding-bottom:6px;border-bottom:1px solid #22211E;margin-top:16px">Troškovi</p>
        <div class="mn" style="padding-top:4px">${[['Ski pas, 1 dan', '34,00'], ['Autobus, oba smera', '2,00'], ['Ručak', '15,00']].map(([a, b]) => `<div class="ld" style="padding:3px 0"><span>${a}</span><i></i><span>${b}${nb}€</span></div>`).join('')}
        <div class="ld" style="padding-top:6px;margin-top:4px;border-top:1px solid #22211E"><span>Ukupno</span><i style="border:0"></i><span class="fig" style="font-size:17px;letter-spacing:0">51,00${nb}€</span></div></div>
      </div>
      <div class="row mn" style="position:absolute;left:0;right:0;bottom:0;height:52px;padding:0 16px;border-top:1px solid #D9D2C3"><span style="display:flex;gap:8px;align-items:center">${ic('arrowL', 18)} Dan 02</span><span style="display:flex;gap:8px;align-items:center">Dan 04 ${ic('arrowR', 18)}</span></div>
    </div>
  </div>
</div></div>`;

const pins = [[80, 360], [140, 280], [230, 200], [290, 260], [315, 125]];
const places = [['Aerodrom Soči', 'Dan 01', '0'], ['Estosadok', 'Dani 01–08', '38'], ['Rosa Khutor', 'Dan 02', '43'], ['Gazprom Laura', 'Dan 03', '52'], ['Krasnaja Poljana', 'Dan 05', '64']];
const map = () => `<div class="sC scr">
  <svg width="390" height="470" style="position:absolute;top:0;left:0">
    <rect width="390" height="470" fill="#EFEAE0"/>
    <path d="M0 240 C40 260 70 320 50 380 S30 440 40 470 L0 470Z" fill="#DCE0D8"/>
    ${topo(390, 470, { cx: 0.7, cy: 0.35, n: 14, R: 0.95, seed: 2, stroke: '#B5AC99', op: 0.6 })}
    <path d="M-10 120 C80 140 140 110 220 150 S330 160 400 140" stroke="#D9D2C3" stroke-width="5" fill="none"/>
    <path d="M80 360 C100 330 125 310 140 280 C160 240 195 217 230 200 C262 187 300 175 315 125" stroke="${RUST}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M230 200 C245 230 265 250 290 260" stroke="${RUST}" stroke-width="3" fill="none" stroke-dasharray="1 7" stroke-linecap="round"/>
    <text x="24" y="440" font-family="IBM Plex Mono" font-size="11" letter-spacing=".06em" fill="#6B665C">CRNO MORE</text>
    <g transform="translate(340 420)" stroke="#22211E" fill="none" stroke-width="1.2"><path d="M0 -16 L5 0 L0 -4 L-5 0Z" fill="#22211E"/></g><text x="336" y="448" font-family="IBM Plex Mono" font-size="11" fill="#22211E">N</text>
  </svg>
  ${pins.map(([x, y], i) => `<div class="pin ${i === 3 ? '' : 'o'}" style="position:absolute;left:${x - 13}px;top:${y - 13}px">${i + 1}</div>`).join('')}
  <div class="row" style="position:absolute;top:54px;left:12px;right:12px;height:48px"><span class="ib" style="background:#F4F1EA;border-radius:4px;box-shadow:inset 0 0 0 1px #D9D2C3">${ic('arrowL', 22)}</span><span class="mn" style="background:#F4F1EA;padding:6px 10px;border-radius:4px;box-shadow:inset 0 0 0 1px #D9D2C3">1:250.000</span></div>
  <div style="position:absolute;left:0;right:0;top:470px;bottom:0;background:#F4F1EA;border-top:1px solid #22211E;padding:12px 24px 0">
    <div class="row mn"><span>Ruta · ${R.days}${nb}dana</span><span class="sec">km od aerodroma</span></div>
    ${places.map((p, i) => `<div class="row" style="gap:12px;justify-content:flex-start;padding:8px 0;border-bottom:1px solid #D9D2C3;${i ? '' : 'margin-top:8px;border-top:1px solid #D9D2C3'}"><span class="pin ${i === 3 ? '' : 'o'}">${i + 1}</span><div style="flex:1"><p class="t5 ${i === 3 ? 'sb' : ''}">${p[0]}</p></div><span class="mn sec" style="width:80px">${p[1]}</span><span class="mn num" style="width:28px;text-align:right">${p[2]}</span></div>`).join('')}
  </div>
</div>`;

const chapters = [['00:00', 'Zašto online'], ['01:12', 'Gde se kupuje pas'], ['03:40', 'Popusti za više dana'], ['06:05', 'Iznajmljivanje opreme']];
const video = () => `<div class="sC scr"><div style="padding-top:54px">
  <div class="row" style="height:48px;padding:0 12px"><span class="ib">${ic('arrowL', 22)}</span><span class="mn">Lekcija 04 / 09</span><span class="ib"></span></div>
  <div style="position:relative">${photo(img(R.slug, 'gallery-3'), 390, 220, { route: false })}
    <div style="position:absolute;left:50%;top:50%;margin:-28px 0 0 -28px;width:56px;height:56px;border-radius:4px;background:#22211E;color:#F4F1EA;display:flex;align-items:center;justify-content:center">${ic('play', 24, 'fill="currentColor"')}</div>
    <p class="mn" style="position:absolute;left:12px;bottom:12px;background:#22211E;color:#F4F1EA;padding:2px 6px;border-radius:2px">02:14 / 08:20</p></div>
  <div style="height:3px;background:#D9D2C3"><div style="width:27%;height:100%;background:#22211E"></div></div>
  <div style="padding:20px 24px 0">
    <h2 class="t2">Kako da kupiš ski pas online</h2>
    <p class="t5 sec" style="margin-top:4px">8 minuta · snimljeno u Estosadoku, januar 2026.</p>
    <p class="mn" style="padding-bottom:6px;border-bottom:1px solid #22211E;margin-top:20px">Poglavlja</p>
    ${chapters.map((c, i) => `<div class="t5" style="display:flex;gap:16px;padding:9px 0;border-bottom:1px solid #D9D2C3;${i === 1 ? 'font-weight:600' : ''}"><span class="mn ${i === 1 ? '' : 'sec'}" style="width:44px;padding-top:2px">${c[0]}</span><span style="flex:1">${c[1]}</span>${i === 1 ? `<span class="mn">Sada</span>` : ''}</div>`).join('')}
    <p class="mn" style="padding-bottom:6px;border-bottom:1px solid #22211E;margin-top:20px">Uz lekciju</p>
    ${[['Budžet tabela', 'Sheets'], ['Cene ski pasova 2026', 'PDF']].map((m) => `<div class="row t5" style="padding:9px 0;border-bottom:1px solid #D9D2C3"><span>${m[0]} <span class="mn sec">· ${m[1]}</span></span>${ic('download', 20)}</div>`).join('')}
  </div>
</div></div>`;

const tile = (inner) => `<div class="sC" style="width:390px;height:236px;overflow:hidden;position:relative">${inner}</div>`;
const states = {
  empty: () => tile(`<div style="padding:36px 32px"><p class="mn sec">Moja putovanja · 0</p><p class="t3" style="margin-top:8px">Dnevnik je još prazan.</p><p class="t5 sec">Kad kupiš prvu rutu, ovde se upisuje.</p><span class="btn s sm" style="margin-top:16px">Pogledaj rute</span></div>`),
  loading: () => tile(`<div style="padding:32px 24px">${[0, 1].map(() => `<div style="display:flex;gap:16px;padding:12px 0;border-top:1px solid #D9D2C3"><div style="flex:1"><div class="skel" style="height:12px;width:30%"></div><div class="skel" style="height:20px;width:60%;margin-top:8px"></div></div><div class="skel" style="width:56px;height:56px"></div></div>`).join('')}</div>`),
  error: () => tile(`<div style="padding:24px"><div class="skel" style="height:120px;background:#ECE7DC"></div></div><div style="position:absolute;left:16px;right:16px;bottom:16px;background:#22211E;color:#F4F1EA;border-radius:4px;padding:12px 16px;display:flex;align-items:center;gap:12px" class="t5">${ic('wifiOff', 20)}<span style="flex:1">Nema signala. Ništa nije naplaćeno.</span><span class="sb" style="text-decoration:underline;text-underline-offset:3px">Ponovi</span></div>`),
  nf: () => tile(`<div style="padding:36px 32px"><p class="mn sec">404 · 00.0°N 00.0°E</p><p class="t2" style="margin-top:8px">Skrenuo si sa staze.</p><p class="t5 sec">Ova strana ne postoji. Rute su na početnoj.</p><p style="margin-top:12px" class="t5"><span class="btn t">Na početnu</span></p></div>`),
};

const components = () => `
  <div><div class="lab">Dugmad · rđa samo za primarno</div>
   <div class="stack"><div class="hrow"><span class="btn p">Kupi blueprint</span><span class="btn s">Pogledaj</span></div><span class="btn t t4">Šta je u paketu</span></div></div>
  <div><div class="lab">Polje za unos · podrazumevano, fokus, greška</div>
   <div class="stack" style="align-items:stretch"><div class="inp"><span class="ph">tvoj@email.com</span></div><div class="inp f">ti@primer.rs<span class="caret"></span></div><div><div class="inp e">ti@primer</div><p class="err">${ic('alert', 16)} Proveri email adresu.</p></div></div></div>
  <div><div class="lab">Cena · redovna i akcijska</div>
   <div class="hrow" style="gap:24px;align-items:baseline"><span class="fig num" style="font-size:28px">${eur(39)}</span><span><span class="fig num" style="font-size:28px">${eur(29)}</span> <s class="t5 sec num">${eur(49)}</s></span></div>
   <div class="mn" style="margin-top:8px"><div class="ld"><span>Ukupno</span><i></i><span>29,00${nb}€</span></div></div></div>
  <div><div class="lab">Sloj podataka · IBM Plex Mono 12, +0,06 em</div><div class="hrow">${[['altitude', `2.320${nb}m`], ['snow', `77${nb}km`], ['days', `Dan 03`]].map((s) => `<span class="tag mn">${ic(s[0], 16)}${s[1]}</span>`).join('')}</div></div>`;

module.exports = {
  key: 'C', name: 'Ekspedicioni papir', cls: 'sC', css,
  titleHtml: `<span class="t1" style="font-size:48px">Ekspedicioni papir</span>`,
  mood: 'Terenska beležnica: topao papir, serif naslovi, podaci u monospace-u, ruta iscrtana rđom preko fotografije. Linije umesto senki, ništa prozirno.',
  pageSheet: 'paperl', pageScreens: 'paper',
  fontLabel: `Source Serif 4 (naslovi) · IBM Plex Sans (tekst) · IBM Plex Mono (podaci)`,
  colors: [
    { role: 'Papir', hex: '#F4F1EA', note: 'osnova' },
    { role: 'Linija', hex: '#D9D2C3', note: 'umesto senke' },
    { role: 'Mastilo', hex: '#22211E', on: '#F4F1EA', onLabel: 'na papiru' },
    { role: 'Sekundarno', hex: '#6B665C', on: '#F4F1EA', onLabel: 'na papiru' },
    { role: 'Karton', hex: '#FBF9F4', note: 'kartice' },
    { role: 'Akcenat · rđa', hex: '#9A3B1E', on: '#FFFFFF', onLabel: 'beli tekst' },
  ],
  scale: [
    { px: '40 / 64', spec: 'Serif 600 · 1,1', html: `<p class="t1">Kreni našim stopama.</p>` },
    { px: '28 / 40', spec: 'Serif 600 · 1,14', html: `<p class="t2">Do 10× manje para.</p>` },
    { px: '20 / 24', spec: 'Serif 600 · 1,25', html: `<p class="t3">Šta dobijaš</p>` },
    { px: '17', spec: 'Plex 400 · 1,5', html: `<p class="t4">Gde se spava i koliko košta. Đorđe je proverio svaku žičaru i ćevabdžinicu.</p>` },
    { px: '14', spec: 'Plex 400 · 1,43', html: `<p class="t5 sec">Akcija važi do 3.${nb}januara 2027.</p>` },
    { px: '12', spec: 'Mono · +0,06 em', html: `<p class="mn">Dan 03 / 08 · 43.68°N · 2.320${nb}m</p>` },
  ],
  radii: [[6, '6 px', 'kartice'], [4, '4 px', 'dugmad'], [2, '2 px', 'oznake']],
  components,
  screens: { home, trip, checkout, desktop, success, account, email, day, map, video, states },
  ph: { home: { bg: '#F4F1EA' }, trip: { bg: '#F4F1EA' }, checkout: { bg: '#E2DCCE' }, success: { bg: '#F4F1EA' }, account: { bg: '#F4F1EA' }, day: { bg: '#F4F1EA' }, map: { bg: '#F4F1EA' }, video: { bg: '#F4F1EA' } },
  cap: {
    home: 'Terenske kartice: zaglavlje u mono-u, ruta rđom preko fotografije, podaci u tabeli.',
    trip: 'Poređenje kao račun, dan po dan odmah ispod. Traka za kupovinu je linija.',
    checkout: 'Račun na papiru: stavke, ukupno, jedno polje i jedno dugme.',
    desktop: 'Levo podaci i cena, desno naslagane kartice, dole indeks svih ruta.', deskLabel: 'Desktop početna · kartice + indeks',
    success: 'Potvrda kao pečat u dnevniku, bez animacije.', account: 'Dnevnik kupovina: broj, datum, ruta.',
    email: 'Isti papir i mono račun; najlakše za čitanje u mejl klijentima.',
    day: 'Kartica dana sa isečkom rute; stare kartice ispod, blago zakrenute.', map: 'Izohipse, ruta rđom, km od aerodroma u mono-u.', video: 'Plejer je miran, poglavlja kao sadržaj knjige.',
    states: { empty: 'Prazno stanje', loading: 'Učitavanje', error: 'Greška (toast)', nf: '404' },
  },
  notes: {
    now: [
      ['Ruta kao potpis', 'Rđasta linija i izohipse su jedini ukras. Crtaju se u SVG-u, pa važe za svaku fotografiju.'],
      ['Mono za brojeve', 'Dani, koordinate, km i cene u Plex Mono-u. Odmah se vidi šta je podatak.'],
      ['Linije, ne senke', 'Radijus 4–6 px, linija od 1 px. Ništa ne lebdi.'],
      ['Topla fotografija', 'Mat obrada (sepija, manje zasićenja) drži različite snimke na okupu.'],
    ],
    desk: [
      ['Dve kolone', 'Levo odluka (cena, podaci), desno slika. Kao naslovna strana atlasa.'],
      ['Izohipse u pozadini', 'Boja linije #D9D2C3, ispod svega. Ne takmiči se sa sadržajem.'],
      ['Kartice ne rotiraju u 3D', 'Samo 1,5–3° u ravni, kao papir na stolu.'],
    ],
  },
};
