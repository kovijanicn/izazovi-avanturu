const { nb, eur, trips, R, img, ic } = require('./common');

const css = `
.sB{font-family:Onest;color:#F5F5F7;background:#000;font-size:17px;line-height:1.45;letter-spacing:-.005em;position:relative;font-weight:400}
.sB.scr{width:390px;height:844px;overflow:hidden}
.sB .t1{font-size:44px;line-height:1.05;font-weight:600;letter-spacing:-.02em}
.sB .t2{font-size:30px;line-height:1.13;font-weight:600;letter-spacing:-.015em}
.sB .t3{font-size:22px;line-height:1.25;font-weight:600;letter-spacing:-.01em}
.sB .t4{font-size:17px;line-height:1.45}
.sB .t5{font-size:15px;line-height:1.4}
.sB .t6{font-size:12px;line-height:1.33;letter-spacing:0}
.sB .d1{font-size:76px;line-height:1.02;font-weight:600;letter-spacing:-.025em}
.sB .d3{font-size:28px;line-height:1.2;font-weight:500;letter-spacing:-.01em}
.sB .sec{color:#A1A1A6}
.sB .sb{font-weight:600}.sB .md{font-weight:500}
.sB .gl{background:rgba(30,30,32,.55);-webkit-backdrop-filter:blur(30px) saturate(160%);backdrop-filter:blur(30px) saturate(160%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}
.sB .el{background:#1C1C1E}
.sB .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:52px;padding:0 24px;border-radius:999px;font-size:17px;font-weight:600;white-space:nowrap}
.sB .btn.p{background:#F2B35B;color:#000}
.sB .btn.s{background:#2C2C2E;color:#F5F5F7}
.sB .btn.t{padding:0;height:auto;color:#F5F5F7;font-weight:500;gap:2px}
.sB .btn.sm{height:36px;padding:0 16px;font-size:15px}
.sB .btn.lg{height:56px;width:100%}
.sB .circ{width:44px;height:44px;border-radius:22px;display:flex;align-items:center;justify-content:center;flex:none}
.sB .fl{font-size:15px;color:#A1A1A6;margin-bottom:8px}
.sB .inp{height:56px;border-radius:16px;background:#2C2C2E;padding:0 16px;display:flex;align-items:center;font-size:17px;width:100%}
.sB .inp .ph{color:#8E8E93}
.sB .inp.f{box-shadow:inset 0 0 0 2px #F5F5F7}
.sB .inp.e{box-shadow:inset 0 0 0 2px #FF6961}
.sB .err{color:#FF6961;font-size:15px;margin-top:8px;display:flex;gap:6px;align-items:center}
.sB .caret{display:inline-block;width:2px;height:22px;background:#F5F5F7;margin-left:1px}
.sB .pill{display:inline-flex;gap:8px;align-items:center;height:36px;padding:0 14px;border-radius:999px;font-size:15px;white-space:nowrap;flex:none}
.sB .row{display:flex;align-items:center;justify-content:space-between}
.sB .bgimg{position:absolute;inset:-40px;background-size:cover;background-position:center;filter:blur(40px) brightness(.45);transform:scale(1.2)}
.sB .vig{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 40%,rgba(0,0,0,0) 40%,rgba(0,0,0,.75) 100%)}
.sB .stage{position:relative;perspective:1000px}
.sB .cv{position:absolute;overflow:hidden;background:#1C1C1E}
.sB .cv img{width:100%;height:100%;object-fit:cover}
.sB .cv .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 45%,rgba(0,0,0,.7) 100%)}
.sB .bars{display:flex;gap:4px;padding:0 16px}
.sB .bars i{flex:1;height:2px;border-radius:1px;background:rgba(255,255,255,.3)}
.sB .bars i.on{background:#F5F5F7}
.sB .bar{height:8px;border-radius:4px;background:#2C2C2E;margin:8px 0 16px}
.sB .bar i{display:block;height:100%;border-radius:4px;background:#F5F5F7}
.sB .thumb{overflow:hidden;flex:none}.sB .thumb img{width:100%;height:100%;object-fit:cover}
.sB .skel{background:#1C1C1E;border-radius:8px}
.sB .pin{width:28px;height:28px;border-radius:14px;background:#F5F5F7;color:#000;font-size:15px;font-weight:600;display:flex;align-items:center;justify-content:center}
`;

// Kartica sa isečkom u gornjem desnom uglu (clip-path), brojač stoji u isečku.
function notchPath(W, H, r = 28, nw = 72, nh = 40, rn = 14) {
  return `M${r} 0H${W - nw - rn}A${rn} ${rn} 0 0 1 ${W - nw} ${rn}V${nh - rn}A${rn} ${rn} 0 0 0 ${W - nw + rn} ${nh}H${W - rn}A${rn} ${rn} 0 0 1 ${W} ${nh + rn}V${H - r}A${r} ${r} 0 0 1 ${W - r} ${H}H${r}A${r} ${r} 0 0 1 0 ${H - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
}
function cover(t, { W, H, x, y, tf = '', z = 1, op = 1, notch = null, big = 30, sub = true }) {
  const clip = notch ? `clip-path:path('${notchPath(W, H)}');` : `border-radius:28px;`;
  return `<div class="cv" style="left:${x}px;top:${y}px;width:${W}px;height:${H}px;${clip}transform:${tf};z-index:${z};opacity:${op}">
   <img src="${img(t.slug)}"><div class="shade"></div>
   <div style="position:absolute;left:20px;right:20px;bottom:20px"><p style="font-size:${big}px;line-height:1.1;font-weight:600;letter-spacing:-.015em">${t.title}</p>${sub ? `<p class="t5" style="color:rgba(245,245,247,.7);margin-top:4px">${t.region}</p>` : ''}</div></div>
   ${notch ? `<div class="t6 num" style="position:absolute;left:${x + W - 72}px;top:${y}px;width:72px;height:40px;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,.8);z-index:${z + 1}">${notch}</div>` : ''}`;
}

const backdrop = (slug = R.slug) => `<div class="bgimg" style="background-image:url('${img(slug)}')"></div><div class="vig"></div>`;

const home = () => `<div class="sB scr">${backdrop()}
 <div style="position:relative;padding-top:58px">
  <div class="bars"><i class="on"></i><i></i><i></i><i></i><i></i></div>
  <div class="row" style="padding:8px 16px 0 20px"><span class="t5 sb">Izazovi avanturu</span><span class="circ gl">${ic('user', 22)}</span></div>
  <div style="text-align:center;margin-top:8px"><h1 class="t1">${R.country}</h1><p class="t5 sec" style="margin-top:4px">${R.date}</p></div>
  <div class="stage" style="height:428px;margin-top:16px">
   ${cover(trips[4], { W: 288, H: 404, x: 51, y: 8, tf: 'translateX(-252px) rotateY(18deg) scale(.82)', z: 1, op: 0.9, big: 22, sub: false })}
   ${cover(trips[1], { W: 288, H: 404, x: 51, y: 8, tf: 'translateX(252px) rotateY(-18deg) scale(.82)', z: 1, op: 0.9, big: 22, sub: false })}
   ${cover(R, { W: 288, H: 404, x: 51, y: 8, z: 5, notch: '1 / 5' })}
  </div>
  <div style="display:flex;gap:8px;padding-left:16px;overflow:hidden">${R.stats.map((s) => `<span class="pill gl">${ic(s[0], 18)}<span class="num">${s[1]}</span></span>`).join('')}</div>
 </div>
 <div class="gl row" style="position:absolute;left:16px;right:16px;bottom:34px;height:72px;border-radius:36px;padding:0 10px 0 24px">
   <div><p><span class="t3 num">${eur(29)}</span> <s class="t6 sec num">${eur(49)}</s></p><p class="t6 sec">Blueprint · akcija</p></div>
   <span class="btn p">Pogledaj putovanje</span></div>
</div>`;

const buybar = () => `<div class="gl row" style="position:absolute;left:16px;right:16px;bottom:34px;height:72px;border-radius:36px;padding:0 10px 0 24px;z-index:20">
   <div><p><span class="t3 num">${eur(29)}</span> <s class="t6 sec num">${eur(49)}</s></p><p class="t6 sec">Akcija do 3.${nb}januara</p></div>
   <span class="btn p">Kupi blueprint</span></div>`;

const trip = () => `<div class="sB scr">
  <div style="position:relative;height:400px"><img src="${img(R.slug, 'gallery-1')}" style="width:100%;height:100%;object-fit:cover">
   <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.35) 0%,rgba(0,0,0,0) 25%,rgba(0,0,0,0) 45%,#000 100%)"></div>
   <div class="row" style="position:absolute;top:58px;left:16px;right:16px"><span class="circ gl">${ic('chevL', 22)}</span><span class="circ gl">${ic('share', 20)}</span></div>
   <div style="position:absolute;left:20px;right:20px;bottom:8px"><p class="t5 sec">${R.region} · ${R.country}</p><h1 class="t1">${R.title}</h1><p class="t5" style="margin-top:4px">${R.date}</p></div>
  </div>
  <div style="display:flex;gap:8px;padding:16px 0 0 20px;overflow:hidden">${R.stats.map((s) => `<span class="pill el">${ic(s[0], 18)}<span class="num">${s[1]}</span></span>`).join('')}</div>
  <div class="el" style="margin:16px 16px 0;border-radius:28px;padding:20px">
    <h3 class="t3">Agencija ili sam?</h3>
    <div class="row t5" style="margin-top:12px"><span class="sec">Agencija, 8${nb}dana</span><span class="md num">${eur(2400)}</span></div>
    <div class="bar"><i style="width:100%;background:#48484A"></i></div>
    <div class="row t5"><span class="sec">Sam, sa blueprintom</span><span class="md num">${eur(549)}</span></div>
    <div class="bar" style="margin-bottom:12px"><i style="width:22.9%"></i></div>
    <p class="t4 sb">Uštediš ${eur(1851)}.</p>
  </div>
  <div class="el" style="margin:12px 16px 0;border-radius:28px;padding:20px">
    <h3 class="t3">Šta dobijaš</h3>
    ${R.includes.slice(0, 3).map((t, i) => `<div class="t5" style="display:flex;gap:12px;padding:12px 0;border-bottom:1px solid #2C2C2E">${ic(['map', 'bed', 'ticket'][i], 20)}<span>${t}</span></div>`).join('')}
  </div>
  ${buybar()}
</div>`;

const checkout = () => `<div class="sB scr">
  <div style="position:absolute;left:16px;right:16px;top:58px;height:300px;border-radius:28px;overflow:hidden;opacity:.45;transform:scale(.96)"><img src="${img(R.slug, 'gallery-1')}" style="width:100%;height:100%;object-fit:cover"></div>
  <div class="el" style="position:absolute;left:0;right:0;top:108px;bottom:0;border-radius:28px 28px 0 0;padding:8px 20px 0">
    <div style="width:36px;height:5px;border-radius:3px;background:#48484A;margin:0 auto 12px"></div>
    <div class="row"><h2 class="t3">Kupi blueprint</h2><span class="circ" style="background:#2C2C2E">${ic('close', 20)}</span></div>
    <div style="display:flex;gap:16px;align-items:center;margin-top:20px">
      <div class="thumb" style="width:72px;height:72px;border-radius:16px"><img src="${img(R.slug)}"></div>
      <div style="flex:1"><p class="t4 sb">${R.title}</p><p class="t5 sec">${R.days}${nb}dana · digitalni pristup</p></div>
      <div style="text-align:right"><p class="t4 sb num">${eur(29)}</p><s class="t6 sec num">${eur(49)}</s></div>
    </div>
    <div class="row" style="margin-top:20px;padding-top:16px;border-top:1px solid #2C2C2E"><span class="t4 sec">Ukupno, jednom</span><span class="t3 num">${eur(29)}</span></div>
    <div style="margin-top:28px"><p class="fl">Email</p><div class="inp f">ti@primer.rs<span class="caret"></span></div>
    <p class="t5 sec" style="margin-top:8px">Tu stiže link za pristup. Nalog i lozinka ti ne trebaju.</p></div>
    <span class="btn p lg" style="margin-top:28px">Nastavi na plaćanje · ${eur(29)}</span>
    <p class="t6 sec" style="margin-top:16px;display:flex;gap:8px;align-items:center;justify-content:center">${ic('lock', 16)} Kartica preko Lemon Squeezy. Ne čuvamo podatke kartice.</p>
  </div>
</div>`;

const desktop = () => {
  const W = 340, H = 476, x = 550, y = 8;
  const cs = [[-2, 3, 0.68, 28, 0.75, 1], [2, 2, 0.68, 28, 0.75, 1], [-1, 4, 0.82, 18, 0.9, 2], [1, 1, 0.82, 18, 0.9, 2]];
  return `<div class="sB" style="width:1440px;height:900px;overflow:hidden">${backdrop()}
  <div style="position:relative">
  <div class="gl row" style="margin:16px auto 0;width:720px;height:56px;border-radius:28px;padding:0 8px 0 28px">
    <span class="t5 sb">Izazovi avanturu</span><span class="t5" style="display:flex;gap:32px"><span>Putovanja</span><span class="sec">Kako radi</span><span class="sec">Pitanja</span></span><span class="circ" style="background:rgba(255,255,255,.08)">${ic('user', 20)}</span></div>
  <div style="text-align:center;margin-top:32px"><h1 class="d1">${R.country}</h1><p class="t3 sec md" style="margin-top:4px;font-weight:500">${R.date}</p></div>
  <div class="stage" style="height:500px;margin-top:24px;perspective:1400px">
   ${cs.map(([p, t, sc, ry, op, z]) => cover(trips[t], { W, H, x, y, tf: `translateX(${p * (Math.abs(p) === 1 ? 270 : 255)}px) rotateY(${-Math.sign(p) * ry}deg) scale(${sc})`, z, op, big: 28, sub: false })).join('')}
   ${cover(R, { W, H, x, y, z: 5, notch: '1 / 5', big: 40 })}
  </div>
  <div class="row" style="width:900px;margin:16px auto 0">
    <div style="display:flex;gap:8px">${R.stats.map((s) => `<span class="pill gl">${ic(s[0], 18)}<span class="num">${s[1]}</span></span>`).join('')}</div>
    <div style="display:flex;gap:16px;align-items:center"><p><span class="t3 num">${eur(29)}</span> <s class="t6 sec num">${eur(49)}</s></p><span class="btn p">Pogledaj putovanje</span></div>
  </div></div>
</div>`;
};

const success = () => `<div class="sB scr">${backdrop()}
 <div style="position:relative;padding:54px 20px 0">
  <div class="row" style="height:56px;justify-content:flex-end"><span class="circ gl">${ic('close', 20)}</span></div>
  <div style="text-align:center;margin-top:48px">
   <div style="margin:0 auto;width:80px;height:80px;border-radius:40px;box-shadow:inset 0 0 0 1.5px #F5F5F7;display:flex;align-items:center;justify-content:center">${ic('check', 36)}</div>
   <h2 class="t2" style="margin-top:24px">Plaćeno.</h2>
   <p class="t4 sec" style="margin-top:8px">Link za pristup je na putu ka<br><span style="color:#F5F5F7">ti@primer.rs</span></p>
  </div>
  <div class="el" style="margin-top:40px;border-radius:28px;padding:12px;display:flex;gap:16px;align-items:center">
   <div class="thumb" style="width:72px;height:72px;border-radius:16px"><img src="${img(R.slug)}"></div>
   <div style="flex:1"><p class="t4 sb">${R.title}</p><p class="t6 sec">Porudžbina IA-00417</p></div><span class="t4 sb num" style="padding-right:12px">${eur(29)}</span></div>
  <span class="btn p lg" style="margin-top:32px">Otvori moja putovanja</span>
  <p style="text-align:center;margin-top:24px"><span class="btn t t4">Nazad na putovanja</span></p>
 </div></div>`;

const account = () => `<div class="sB scr"><div style="padding:54px 16px 0">
  <div class="row" style="height:56px;padding-left:4px"><span class="t5 sb">Izazovi avanturu</span><span class="circ" style="background:#1C1C1E">${ic('user', 22)}</span></div>
  <h2 class="t2" style="margin:16px 4px 0">Moja putovanja</h2>
  <p class="t5 sec" style="margin:4px 4px 0">ti@primer.rs</p>
  ${[[R, '4. dec 2026.'], [trips[1], '28. nov 2026.']].map(([t, d], i) => `
  <div class="el" style="margin-top:${i ? 12 : 24}px;border-radius:28px;padding:12px;display:flex;gap:16px">
    <div class="thumb" style="width:96px;height:96px;border-radius:16px"><img src="${img(t.slug)}"></div>
    <div style="flex:1;padding-top:4px"><p class="t4 sb">${t.title}</p><p class="t6 sec">Kupljeno ${d}</p>
    <div class="row" style="margin-top:12px"><span class="t6 sec">Materijali u pripremi</span><span class="btn s sm" style="background:#3A3A3C">Otvori</span></div></div></div>`).join('')}
  <p class="t5 sec" style="margin:24px 4px 0">Na drugom uređaju samo upiši isti email. Stiže novi link, bez lozinke.</p>
  <div class="el" style="margin-top:16px;border-radius:28px;padding:0 20px">${['Pošalji mi link ponovo', 'Računi', 'Odjavi se'].map((t, i) => `<div class="row t4" style="height:52px;${i ? 'border-top:1px solid #2C2C2E' : ''}"><span>${t}</span>${ic('chevR', 18, 'style="color:#636366"')}</div>`).join('')}</div>
</div></div>`;

const email = () => `<div class="sB" style="width:600px;height:860px;overflow:hidden;background:#0A0A0B">
  <div style="padding:16px 32px;border-bottom:1px solid #2C2C2E" class="t5"><p><span class="sec">Od:</span> Izazovi avanturu</p><p><span class="sec">Tema:</span> <span class="sb">Tvoj blueprint: Rosa Khutor</span></p></div>
  <div style="margin:24px 32px;border-radius:28px;overflow:hidden;background:#000">
    <div style="position:relative;height:280px"><img src="${img(R.slug, 'gallery-1')}" style="width:100%;height:100%;object-fit:cover"><div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 40%,#000 100%)"></div>
      <div style="position:absolute;left:40px;bottom:16px"><p class="t5 sb">Izazovi avanturu</p><h1 class="t1">Blueprint je tvoj.</h1></div></div>
    <div style="padding:16px 40px 40px">
      <p class="t4 sec">Dugme ispod otvara tvoja putovanja, bez lozinke. Link važi 24 sata, posle toga upiši email na sajtu i stiže novi.</p>
      <span class="btn p" style="margin-top:24px">Otvori moja putovanja</span>
      <div class="el t5" style="margin-top:32px;border-radius:16px;padding:8px 20px">
        ${[['Rosa Khutor · blueprint', eur(49)], ['Akcija do 3. januara', `−${eur(20)}`]].map(([a, b]) => `<div class="row" style="padding:8px 0;border-bottom:1px solid #2C2C2E"><span class="sec">${a}</span><span class="num">${b}</span></div>`).join('')}
        <div class="row t4 sb" style="padding:8px 0"><span>Ukupno</span><span class="num">${eur(29)}</span></div>
      </div>
      <p class="t6 sec" style="margin-top:12px">Porudžbina IA-00417 · 4.${nb}12.${nb}2026. · Pitanja? Odgovori na ovaj mejl.</p>
    </div>
  </div>
</div>`;

const day = () => `<div class="sB scr">${backdrop(trips[0].slug)}
 <div style="position:relative;padding-top:58px">
  <div class="row" style="padding:0 16px"><span class="circ gl">${ic('chevL', 22)}</span><span class="t5 sb">Dan 3 od 8</span><span class="circ gl">${ic('list', 20)}</span></div>
  <div class="bars" style="margin-top:16px">${Array.from({ length: 8 }, (_, i) => `<i class="${i < 3 ? 'on' : ''}"></i>`).join('')}</div>
  <div style="position:relative;margin:40px 16px 0;height:600px">
    <div class="el" style="position:absolute;inset:0;border-radius:28px;transform-origin:50% 0;transform:translateY(-24px) scale(.88);opacity:.35"></div>
    <div class="el" style="position:absolute;inset:0;border-radius:28px;transform-origin:50% 0;transform:translateY(-12px) scale(.94);opacity:.6"></div>
    <div class="el" style="position:absolute;inset:0;border-radius:28px;overflow:hidden">
      <div style="height:150px;position:relative"><img src="${img(R.slug, 'gallery-2')}" style="width:100%;height:100%;object-fit:cover"><div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(28,28,30,0) 40%,#1C1C1E 100%)"></div></div>
      <div style="padding:0 20px 20px">
        <h2 class="t2">Gazprom Laura</h2><p class="t5 sec">Utorak · skijanje ceo dan</p>
        <div style="margin-top:16px;background:#2C2C2E;border-radius:16px;padding:12px 16px;display:flex;gap:12px;align-items:center">${ic('bus', 22)}<div><p class="t5 sb">Estosadok → Laura</p><p class="t6 sec">Autobus · 15${nb}min · 9${nb}km</p></div></div>
        <p class="t6 sec" style="margin-top:16px">MESTA</p>
        ${['Kabinska žičara, polazak 9:00', 'Plave staze na vrhu', 'Ručak na pola staze'].map((t, i) => `<div class="t5" style="display:flex;gap:12px;align-items:center;padding:8px 0;border-bottom:1px solid #2C2C2E"><span class="pin" style="width:24px;height:24px;font-size:12px">${i + 1}</span>${t}</div>`).join('')}
        <p class="t6 sec" style="margin-top:16px">TROŠKOVI DANA</p>
        ${[['Ski pas, 1 dan', 34], ['Autobus, oba smera', 2], ['Ručak', 15]].map(([a, b]) => `<div class="row t5" style="padding:4px 0"><span class="sec">${a}</span><span class="num">${eur(b)}</span></div>`).join('')}
        <div class="row t4 sb" style="padding-top:8px;margin-top:4px;border-top:1px solid #2C2C2E"><span>Ukupno</span><span class="num">${eur(51)}</span></div>
      </div>
    </div>
  </div>
 </div></div>`;

const pins = [[80, 370], [140, 290], [230, 205], [290, 265], [315, 130]];
const places = [['Aerodrom Soči', 'Dan 1'], ['Estosadok', 'Dani 1–8 · smeštaj'], ['Rosa Khutor', 'Dan 2'], ['Gazprom Laura', 'Dan 3'], ['Krasnaja Poljana', 'Dan 5']];
const map = () => `<div class="sB scr">
  <svg width="390" height="520" style="position:absolute;inset:0" viewBox="0 0 390 520">
   <rect width="390" height="520" fill="#101012"/>
   <path d="M0 250 C40 270 70 330 50 390 S30 470 60 520 L0 520Z" fill="#0C1620"/>
   ${require('./common').topo(390, 520, { cx: 0.7, cy: 0.35, n: 10, R: 0.9, seed: 2, stroke: '#FFFFFF', op: 0.06 })}
   <path d="M-10 130 C80 150 140 120 220 160 S330 170 400 150" stroke="#2C2C2E" stroke-width="5" fill="none"/>
   <path d="M60 520 C90 420 120 360 150 300 S200 220 260 200 S330 120 360 60" stroke="#2C2C2E" stroke-width="4" fill="none"/>
   <path d="M80 370 C100 340 125 320 140 290 C160 250 195 222 230 205 C262 192 300 180 315 130" stroke="#F5F5F7" stroke-width="3" fill="none" stroke-linecap="round"/>
   <path d="M230 205 C245 235 265 255 290 265" stroke="#F5F5F7" stroke-width="3" fill="none" stroke-dasharray="2 6" stroke-linecap="round"/>
  </svg>
  ${pins.map(([x, y], i) => `<div class="pin" style="position:absolute;left:${x - 14}px;top:${y - 14}px;${i === 3 ? 'background:#F2B35B;transform:scale(1.25)' : ''}">${i + 1}</div>`).join('')}
  <div class="row" style="position:absolute;top:58px;left:16px;right:16px"><span class="circ gl">${ic('chevL', 22)}</span><span class="pill gl t5">${R.title} · 64${nb}km</span><span class="circ gl">${ic('compass', 22)}</span></div>
  <div class="el" style="position:absolute;left:8px;right:8px;top:448px;bottom:8px;border-radius:28px 28px 41px 41px;padding:8px 20px 0">
    <div style="width:36px;height:5px;border-radius:3px;background:#48484A;margin:0 auto 12px"></div>
    ${places.map((p, i) => `<div class="row" style="justify-content:flex-start;gap:16px;padding:9px 0;${i ? 'border-top:1px solid #2C2C2E' : ''}"><span class="pin" style="${i === 3 ? 'background:#F2B35B' : 'background:#2C2C2E;color:#F5F5F7'}">${i + 1}</span><div style="flex:1"><p class="t4 ${i === 3 ? 'sb' : ''}">${p[0]}</p></div><span class="t6 sec">${p[1]}</span></div>`).join('')}
    <div style="display:flex;gap:8px;margin-top:16px"><span class="btn s sm" style="flex:1">${ic('map', 18)} Google mape</span><span class="btn s sm" style="flex:1">${ic('download', 18)} GPX</span></div>
  </div>
</div>`;

const chapters = [['00:00', 'Zašto online'], ['01:12', 'Gde se kupuje pas'], ['03:40', 'Popusti za više dana'], ['06:05', 'Iznajmljivanje opreme']];
const video = () => `<div class="sB scr"><div style="padding-top:54px">
  <div style="position:relative;height:220px"><img src="${img(R.slug, 'gallery-3')}" style="width:100%;height:100%;object-fit:cover">
    <div style="position:absolute;inset:0;background:rgba(0,0,0,.35)"></div>
    <div class="circ gl" style="position:absolute;left:50%;top:50%;width:64px;height:64px;border-radius:32px;margin:-40px 0 0 -32px">${ic('pause', 28)}</div>
    <div class="gl" style="position:absolute;left:12px;right:12px;bottom:12px;height:44px;border-radius:22px;display:flex;align-items:center;gap:12px;padding:0 16px" ><span class="t6 num">02:14</span><div style="flex:1;height:4px;border-radius:2px;background:rgba(255,255,255,.25)"><div style="width:27%;height:100%;border-radius:2px;background:#F5F5F7"></div></div><span class="t6 num sec">08:20</span></div>
  </div>
  <div style="padding:20px 16px 0">
    <p class="t6 sec" style="padding:0 4px">LEKCIJA 4 OD 9 · 8${nb}MIN</p>
    <h2 class="t3" style="margin-top:4px;padding:0 4px">Kako da kupiš ski pas online</h2>
    <div class="el" style="margin-top:16px;border-radius:28px;padding:8px">
     ${chapters.map((c, i) => `<div class="t4" style="display:flex;gap:16px;align-items:center;height:48px;padding:0 12px;border-radius:20px;${i === 1 ? 'background:#3A3A3C' : ''}"><span class="t5 num ${i === 1 ? '' : 'sec'}" style="width:48px">${c[0]}</span><span class="${i === 1 ? 'sb' : ''}">${c[1]}</span></div>`).join('')}
    </div>
    <p class="t6 sec" style="margin:20px 4px 8px">UZ LEKCIJU</p>
    <div style="display:flex;gap:8px">${[['Budžet tabela', 'Sheets'], ['Cene pasova', 'PDF']].map((m) => `<div class="el" style="flex:1;border-radius:20px;padding:12px 16px;display:flex;justify-content:space-between;align-items:center"><div><p class="t5 md">${m[0]}</p><p class="t6 sec">${m[1]}</p></div>${ic('download', 20)}</div>`).join('')}</div>
  </div>
</div></div>`;

const tile = (inner, bgSlug) => `<div class="sB" style="width:390px;height:236px;overflow:hidden;position:relative">${inner}</div>`;
const states = {
  empty: () => tile(`<div style="padding:40px 32px;text-align:center">${ic('map', 32, 'style="color:#A1A1A6"')}<p class="t4 sb" style="margin-top:12px">Još nemaš putovanja.</p><p class="t5 sec">Kad kupiš blueprint, ovde te čeka.</p><span class="btn s sm" style="margin-top:16px">Pogledaj putovanja</span></div>`),
  loading: () => tile(`<div style="padding:24px 16px">${[0, 1].map(() => `<div class="el" style="border-radius:28px;padding:12px;display:flex;gap:16px;margin-bottom:12px"><div class="skel" style="width:72px;height:72px;border-radius:16px;background:#2C2C2E"></div><div style="flex:1;padding-top:12px"><div class="skel" style="height:16px;width:60%;background:#2C2C2E"></div><div class="skel" style="height:12px;width:40%;margin-top:12px;background:#2C2C2E"></div></div></div>`).join('')}</div>`),
  error: () => tile(`<div style="position:absolute;inset:0;background:url('${img(R.slug, 'gallery-1')}') center/cover;filter:brightness(.6)"></div><div class="gl" style="position:absolute;left:16px;right:16px;bottom:16px;border-radius:28px;padding:12px 12px 12px 20px;display:flex;align-items:center;gap:12px" class="t5">${ic('wifiOff', 20)}<span class="t5" style="flex:1">Veza je pukla. Ništa nije naplaćeno.</span><span class="btn s sm">Ponovi</span></div>`),
  nf: () => tile(`<div style="padding:40px 32px;text-align:center"><p class="t6 sec num">404</p><p class="t3" style="margin-top:4px">Ova staza ne postoji.</p><p class="t5 sec" style="margin-top:4px">Link je možda star.</p><span class="btn s sm" style="margin-top:16px">Na početnu</span></div>`),
};

const components = () => `
  <div><div class="lab">Dugmad · amber samo za primarno</div>
   <div class="stack"><div class="hrow"><span class="btn p">Kupi blueprint</span><span class="btn s">Pogledaj</span></div><span class="btn t t4">Šta je u paketu ${ic('chevR', 16)}</span></div></div>
  <div><div class="lab">Polje za unos · podrazumevano, fokus, greška</div>
   <div class="stack" style="align-items:stretch"><div class="inp"><span class="ph">tvoj@email.com</span></div><div class="inp f">ti@primer.rs<span class="caret"></span></div><div><div class="inp e">ti@primer</div><p class="err">${ic('alert', 16)} Proveri email adresu.</p></div></div></div>
  <div><div class="lab">Cena · redovna i akcijska</div>
   <div class="hrow" style="gap:24px;align-items:baseline"><span class="t2 num">${eur(39)}</span><span><span class="t2 num">${eur(29)}</span> <s class="t5 sec num">${eur(49)}</s></span></div></div>
  <div><div class="lab">Staklo · samo plutajuće kontrole</div><div class="hrow rast" style="position:relative;border-radius:16px;overflow:hidden;padding:12px;background:url('${img(R.slug)}') center 30%/cover">${R.stats.slice(0, 2).map((s) => `<span class="pill gl">${ic(s[0], 18)}<span class="num">${s[1]}</span></span>`).join('')}<span class="circ gl">${ic('user', 20)}</span></div></div>`;

module.exports = {
  key: 'B', name: 'Tamni prostorni', cls: 'sB', css,
  titleHtml: `<span class="t1" style="font-size:48px">Tamni prostorni</span>`,
  mood: 'Kao visionOS: crna soba, fotografije lebde u dubini. Staklo samo na kontrolama koje plutaju, sve ostalo je puna tamna površina. Bez sjaja, nikad.',
  pageSheet: 'black', pageScreens: 'dark',
  fontLabel: `Onest, varijabilni · težine 500 i 600 · telefon / desktop`,
  colors: [
    { role: 'Pozadina', hex: '#000000', note: 'osnova' },
    { role: 'Uzdignuto', hex: '#1C1C1E', note: 'paneli' },
    { role: 'Tekst', hex: '#F5F5F7', on: '#000000', onLabel: 'na crnoj' },
    { role: 'Sekundarni tekst', hex: '#A1A1A6', on: '#1C1C1E', onLabel: 'na panelu' },
    { role: 'Staklo', hex: '#1E1E20', note: '55%, blur 30' },
    { role: 'Akcenat · sumrak', hex: '#F2B35B', on: '#000000', onLabel: 'crni tekst' },
  ],
  scale: [
    { px: '44 / 76', spec: '600 · 1,05', html: `<p class="t1">Kreni našim stopama.</p>` },
    { px: '30 / 44', spec: '600 · 1,13', html: `<p class="t2">Do 10× manje para.</p>` },
    { px: '22 / 28', spec: '600 · 1,25', html: `<p class="t3">Šta dobijaš</p>` },
    { px: '17', spec: '400 · 1,45', html: `<p class="t4">Gde se spava i koliko košta. Đorđe je proverio svaku žičaru i ćevabdžinicu.</p>` },
    { px: '15', spec: '400 · 1,4', html: `<p class="t5 sec">Akcija važi do 3.${nb}januara 2027.</p>` },
    { px: '12', spec: '400 · 1,33', html: `<p class="t6 sec">KRASNODAR · 8${nb}DANA · 2.320${nb}M</p>` },
  ],
  radii: [[28, '28 px', 'paneli'], [16, '16 px', 'unutra'], [40, 'pun', 'kontrole']],
  components,
  screens: { home, trip, checkout, desktop, success, account, email, day, map, video, states },
  ph: { home: { sb: '#fff', hi: '#fff', bg: '#000' }, trip: { sb: '#fff', hi: '#fff', bg: '#000' }, checkout: { sb: '#fff', hi: '#fff', bg: '#000' }, success: { sb: '#fff', hi: '#fff', bg: '#000' }, account: { sb: '#fff', hi: '#fff', bg: '#000' }, day: { sb: '#fff', hi: '#fff', bg: '#000' }, map: { sb: '#fff', hi: '#fff', bg: '#000' }, video: { sb: '#fff', hi: '#fff', bg: '#000' } },
  cap: {
    home: 'Najbliže referenci: ±1 na 0,82 i 18°, isečak sa brojačem 1 / 5.',
    trip: 'Fotografija prelazi u crno. Paneli puni, staklo samo na dugmadima i traci.',
    checkout: 'Donji list iznad prigušene strane. Jedno polje, amber dugme sa cenom.',
    desktop: 'Pet kartica u dubini, plutajuća staklena navigacija. Isti raspored kao na referenci.',
    success: 'Zamućena fotografija putovanja ostaje kao nastavak.', account: 'Paneli od 28 px, slika 16 px unutra: koncentrični radijusi.',
    email: 'Tamni mejl rizikuje kod klijenata koji obrću boje; treba test.',
    day: 'Kartice dana sa dubinom; tamna soba, fotografija dana iza.', map: 'Tamna mapa, ruta belom. Aktivna tačka je amber (aktivno stanje).', video: 'Ovde je pravac najjači: plejer je ceo ekran, kontrole su staklo.',
    states: { empty: 'Prazno stanje', loading: 'Učitavanje', error: 'Greška (toast)', nf: '404' },
  },
  notes: {
    now: [
      ['Dubina umesto dekoracije', 'Rotacija, skala i opacitet prave prostor. Nema sjaja, senki u boji ni gradijenata u tekstu.'],
      ['Staklo samo kad pluta', 'Brojač, statistika i traka za kupovinu. Sadržaj stoji na punom panelu.'],
      ['Amber sa crnim tekstom', 'Kontrast 11:1. Jedina topla boja u celoj sobi.'],
      ['Zatamnjenje 35%', 'Ispod stakla iznad svetle fotografije, da tekst ostane čitljiv.'],
    ],
    desk: [
      ['Pet kartica', '±2 na 0,68, 28° i 75% opaciteta, kao u art direkciji.'],
      ['Plutajuća navigacija', 'Staklena traka od 720 px, odvojena od ivica.'],
      ['Cena uz statistiku', 'Isti red, da odluka ne traži skrol.'],
    ],
  },
};
