const { nb, eur, trips, R, img, ic } = require('./common');

const css = `
.sA{font-family:Geist;color:#1D1D1F;background:#fff;font-size:17px;line-height:1.47;letter-spacing:-.022em;position:relative}
.sA.scr{width:390px;height:844px;overflow:hidden}
.sA .t1{font-size:48px;line-height:1.05;font-weight:600;letter-spacing:-.015em}
.sA .t2{font-size:32px;line-height:1.125;font-weight:600;letter-spacing:-.015em}
.sA .t3{font-size:24px;line-height:1.17;font-weight:600;letter-spacing:-.018em}
.sA .t4{font-size:17px;line-height:1.47}
.sA .t5{font-size:14px;line-height:1.43;letter-spacing:-.016em}
.sA .t6{font-size:12px;line-height:1.33;letter-spacing:-.01em}
.sA .d1{font-size:80px;line-height:1.05;font-weight:600;letter-spacing:-.015em}
.sA .d2{font-size:48px;line-height:1.08;font-weight:600;letter-spacing:-.015em}
.sA .d3{font-size:28px;line-height:1.14;font-weight:400;letter-spacing:-.018em}
.sA .sec{color:#6E6E73}
.sA .sb{font-weight:600}
.sA .md{font-weight:500}
.sA .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 24px;border-radius:999px;font-size:17px;font-weight:500;letter-spacing:-.022em;white-space:nowrap}
.sA .btn.p{background:#B4441B;color:#fff}
.sA .btn.s{box-shadow:inset 0 0 0 1px #1D1D1F;color:#1D1D1F}
.sA .btn.t{padding:0;height:auto;color:#1D1D1F;gap:2px}
.sA .btn.sm{height:32px;padding:0 16px;font-size:14px}
.sA .btn.lg{height:56px;width:100%}
.sA .fl{font-size:14px;line-height:20px;color:#6E6E73;margin-bottom:8px}
.sA .inp{height:52px;border-radius:12px;box-shadow:inset 0 0 0 1px #D2D2D7;padding:0 16px;display:flex;align-items:center;font-size:17px;background:#fff;width:100%}
.sA .inp .ph{color:#6E6E73}
.sA .inp.f{box-shadow:inset 0 0 0 2px #1D1D1F}
.sA .inp.e{box-shadow:inset 0 0 0 2px #D70015}
.sA .err{color:#D70015;font-size:14px;line-height:20px;margin-top:8px;display:flex;gap:4px;align-items:center}
.sA .caret{display:inline-block;width:2px;height:22px;background:#1D1D1F;margin-left:1px}
.sA .tag{display:inline-flex;gap:8px;align-items:center;height:32px;padding:0 12px;border-radius:999px;background:#F5F5F7;font-size:14px;letter-spacing:-.016em}
.sA .hair{height:1px;background:#D2D2D7}
.sA .ib{width:44px;height:44px;display:flex;align-items:center;justify-content:center}
.sA .gnav{height:44px;display:flex;align-items:center;justify-content:space-between;padding:0 12px 0 24px}
.sA .wm{font-size:17px;font-weight:600;letter-spacing:-.03em}
.sA .stage{position:relative;height:400px;perspective:1200px}
.sA .cc{position:absolute;top:8px;left:51px;width:288px;height:384px;border-radius:18px;overflow:hidden;background:#F5F5F7}
.sA .cc img{width:100%;height:100%;object-fit:cover}
.sA .prog{display:flex;gap:8px;justify-content:center}
.sA .prog i{width:24px;height:2px;border-radius:1px;background:#D2D2D7}
.sA .prog i.on{background:#1D1D1F}
.sA .st3{display:grid;grid-template-columns:repeat(3,1fr);margin:24px 24px 0}
.sA .st3>div{padding:0 8px;text-align:center;border-left:1px solid #D2D2D7}
.sA .st3>div:first-child{border-left:0}
.sA .chap{padding:32px 24px}
.sA .grey{background:#F5F5F7}
.sA .bar{height:8px;border-radius:4px;background:#D2D2D7;margin:8px 0 16px}
.sA .bar i{display:block;height:100%;border-radius:4px;background:#1D1D1F}
.sA .li{display:flex;gap:16px;align-items:flex-start;padding:12px 0;border-top:1px solid #D2D2D7}
.sA .li .ic{flex:none;margin-top:2px}
.sA .lnav{position:absolute;top:0;left:0;right:0;height:106px;padding:54px 16px 0 24px;display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,.72);-webkit-backdrop-filter:saturate(180%) blur(20px);backdrop-filter:saturate(180%) blur(20px);box-shadow:0 1px 0 rgba(0,0,0,.12);z-index:10}
.sA .row{display:flex;align-items:center;justify-content:space-between}
.sA .thumb{border-radius:10px;overflow:hidden;flex:none}
.sA .thumb img{width:100%;height:100%;object-fit:cover}
.sA .card{background:#fff;border-radius:18px;overflow:hidden}
.sA .skel{background:#EDEDF0;border-radius:6px}
.sA .pin{width:28px;height:28px;border-radius:14px;background:#1D1D1F;color:#fff;font-size:14px;font-weight:600;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px #fff}
.sA .num{font-variant-numeric:tabular-nums}
`;

const buy = (t = R) => `${eur(t.sale ?? t.price)}`;

const home = () => `<div class="sA scr"><div style="padding-top:54px">
  <div class="gnav"><span class="wm">Izazovi avanturu</span><span class="ib">${ic('user', 22)}</span></div>
  <div style="padding:16px 24px 0;text-align:center">
    <h1 class="t1">${R.title}</h1>
    <p class="t4 sec" style="margin-top:8px">${R.region}, ${R.country} · ${R.days}${nb}dana</p>
  </div>
  <div class="stage">
    <div class="cc" style="transform:translateX(-280px) rotateY(12deg) scale(.86)"><img src="${img(trips[4].slug)}"></div>
    <div class="cc" style="transform:translateX(280px) rotateY(-12deg) scale(.86)"><img src="${img(trips[1].slug)}"></div>
    <div class="cc"><img src="${img(R.slug)}"></div>
  </div>
  <div class="prog"><i class="on"></i><i></i><i></i><i></i><i></i></div>
  <div class="st3">
    <div>${ic('altitude', 20)}<p class="t4 sb num">2.320${nb}m</p><p class="t6 sec">Najviša tačka</p></div>
    <div>${ic('snow', 20)}<p class="t4 sb num">77${nb}km</p><p class="t6 sec">Staza</p></div>
    <div>${ic('budget', 20)}<p class="t4 sb num">520${nb}€</p><p class="t6 sec">Budžet, sam</p></div>
  </div>
  <div class="row" style="margin:24px 24px 0;padding-top:16px;border-top:1px solid #D2D2D7">
    <div><p><span class="t3 num">${eur(29)}</span> <s class="t5 sec num">${eur(49)}</s></p><p class="t6 sec">Akcija do 3.${nb}januara</p></div>
    <span class="btn p">Pogledaj</span>
  </div>
</div></div>`;

const trip = () => `<div class="sA scr">
  <div class="lnav"><span class="t4 sb">${R.title}</span><span style="display:flex;gap:16px;align-items:center"><span class="t5 num">${eur(29)}</span><span class="btn p sm">Kupi</span></span></div>
  <div style="height:250px;overflow:hidden"><img src="${img(R.slug, 'gallery-1')}" style="width:100%;height:100%;object-fit:cover;object-position:50% 20%"></div>
  <div style="padding:24px 24px 24px">
    <h2 class="t2">Olimpijske staze iznad Crnog mora.</h2>
    <p class="t5 sec" style="margin-top:8px">${R.days}${nb}dana · 3 ski centra · 2.320${nb}m · 77${nb}km staza</p>
  </div>
  <div class="chap grey" style="padding-top:24px;padding-bottom:24px">
    <h3 class="t3">Agencija ili sam?</h3>
    <div style="margin-top:16px">
      <div class="row t5"><span class="sec">Agencija, 8${nb}dana</span><span class="sb num">${eur(2400)}</span></div>
      <div class="bar"><i style="width:100%;background:#AEAEB2"></i></div>
      <div class="row t5"><span class="sec">Sam, sa blueprintom</span><span class="sb num">${eur(549)}</span></div>
      <div class="bar"><i style="width:22.9%"></i></div>
      <p class="t4"><span class="sb">Uštediš ${eur(1851)}.</span> <span class="sec">Isti smeštaj, iste staze.</span></p>
    </div>
  </div>
  <div class="chap" style="padding-top:24px">
    <h3 class="t3" style="margin-bottom:16px">Šta dobijaš</h3>
    ${R.includes.slice(0, 4).map((t, i) => `<div class="li t4">${ic(['map', 'bed', 'ticket', 'video'][i], 20)}<span>${t}</span></div>`).join('')}
  </div>
</div>`;

const checkout = () => `<div class="sA scr" style="background:#fff">
  <div style="padding-top:54px"><div class="row" style="height:52px;padding:0 12px 0 24px"><span class="t4 sb">Kupovina</span><span class="ib">${ic('close', 22)}</span></div></div>
  <div style="padding:16px 24px 0">
    <h2 class="t2">Proveri i plati.</h2>
    <div class="row" style="margin-top:24px;gap:16px;align-items:flex-start">
      <div class="thumb" style="width:72px;height:72px"><img src="${img(R.slug)}"></div>
      <div style="flex:1"><p class="t4 sb">${R.title}</p><p class="t5 sec">Blueprint · ${R.days}${nb}dana · digitalno</p></div>
      <div style="text-align:right"><p class="t4 sb num">${eur(29)}</p><s class="t5 sec num">${eur(49)}</s></div>
    </div>
    <div class="hair" style="margin:24px 0 16px"></div>
    <div class="row"><span class="t3">Ukupno</span><span class="t3 num">${eur(29)}</span></div>
    <p class="t5 sec" style="margin-top:4px">Plaćaš jednom. Bez pretplate.</p>
    <div style="margin-top:32px">
      <p class="fl">Email za pristup</p>
      <div class="inp f">ti@primer.rs<span class="caret"></span></div>
      <p class="t5 sec" style="margin-top:8px">Na ovu adresu stiže link za pristup. Lozinka ti ne treba.</p>
    </div>
    <span class="btn p lg" style="margin-top:32px">Nastavi na plaćanje</span>
    <p class="t6 sec" style="margin-top:16px;display:flex;gap:8px;align-items:center;justify-content:center">${ic('lock', 16)} Kartica preko Lemon Squeezy. Ne čuvamo podatke kartice.</p>
    <p class="t6 sec" style="margin-top:56px;text-align:center">Uslovi kupovine · Povraćaj novca · Privatnost</p>
  </div>
</div>`;

const desktop = () => {
  const cards = [[-2, 4], [-1, 3], [1, 1], [2, 2], [0, 0]];
  return `<div class="sA" style="width:1440px;height:900px;overflow:hidden">
  <div style="height:48px;border-bottom:1px solid #E8E8ED"><div class="row" style="width:1024px;margin:0 auto;height:48px">
    <span class="wm">Izazovi avanturu</span>
    <span class="t5" style="display:flex;gap:40px"><span>Putovanja</span><span class="sec">Kako radi</span><span class="sec">Pitanja</span></span>
    <span style="display:flex;gap:16px">${ic('user', 20)}</span></div></div>
  <div style="text-align:center;margin-top:48px">
    <h1 class="d1">${R.title}</h1>
    <p class="d3 sec" style="margin-top:8px">${R.region}, ${R.country} · ${R.date}</p>
  </div>
  <div class="stage" style="height:504px;margin-top:32px">
    ${cards.map(([p, t]) => {
      const sc = [0.74, 0.86, 1][2 - Math.abs(p)], dx = [0, 359, 671][Math.abs(p)] * Math.sign(p), ry = -Math.sign(p) * [0, 12, 18][Math.abs(p)];
      return `<div class="cc" style="left:540px;width:360px;height:480px;transform:translateX(${dx}px) rotateY(${ry}deg) scale(${sc});${Math.abs(p) === 2 ? 'opacity:.7' : ''}"><img src="${img(trips[t].slug)}"></div>`;
    }).join('')}
  </div>
  <div class="prog" style="margin-top:8px"><i class="on"></i><i></i><i></i><i></i><i></i></div>
  <div class="row" style="width:880px;margin:32px auto 0">
    <div style="display:flex;gap:40px">
      ${R.stats.map((s) => `<div style="display:flex;gap:12px;align-items:center">${ic(s[0], 24)}<div><p class="t4 sb num">${s[1]}</p><p class="t6 sec">${s[2]}</p></div></div>`).join('')}
    </div>
    <div style="display:flex;gap:24px;align-items:center"><p><span class="t3 num">${eur(29)}</span> <s class="t5 sec num">${eur(49)}</s></p><span class="btn p">Pogledaj putovanje</span></div>
  </div>
</div>`;
};

const success = () => `<div class="sA scr"><div style="padding:54px 24px 0">
  <div class="row" style="height:52px;justify-content:flex-end"><span class="ib">${ic('close', 22)}</span></div>
  <div style="margin-top:72px;width:64px;height:64px;border-radius:32px;box-shadow:inset 0 0 0 1.5px #1D1D1F;display:flex;align-items:center;justify-content:center">${ic('check', 32)}</div>
  <h2 class="t2" style="margin-top:24px">Plaćeno.<br>Blueprint je tvoj.</h2>
  <p class="t4 sec" style="margin-top:16px">Link za pristup smo poslali na <span style="color:#1D1D1F">ti@primer.rs</span>. Ako ga ne vidiš za minut, pogledaj i neželjenu poštu.</p>
  <div class="row" style="margin-top:32px;padding:16px 0;border-top:1px solid #D2D2D7;border-bottom:1px solid #D2D2D7;gap:16px">
    <div class="thumb" style="width:56px;height:56px"><img src="${img(R.slug)}"></div>
    <div style="flex:1"><p class="t4 sb">${R.title}</p><p class="t5 sec">Porudžbina IA-00417</p></div><span class="t4 sb num">${eur(29)}</span></div>
  <span class="btn p lg" style="margin-top:40px">Otvori moja putovanja</span>
  <p style="text-align:center;margin-top:24px"><span class="btn t t4">Nazad na putovanja</span></p>
</div></div>`;

const account = () => `<div class="sA scr"><div style="padding-top:54px">
  <div class="gnav"><span class="wm">Izazovi avanturu</span><span class="ib">${ic('user', 22)}</span></div>
  <div style="padding:24px 24px 0">
    <h2 class="t2">Moja putovanja</h2>
    <p class="t5 sec" style="margin-top:4px">ti@primer.rs · prijavljen linkom iz mejla</p>
    ${[[R, '4. decembra 2026.'], [trips[1], '28. novembra 2026.']].map(([t, d]) => `
    <div style="display:flex;gap:16px;padding:16px 0;border-top:1px solid #D2D2D7;margin-top:${t === R ? 24 : 0}px">
      <div class="thumb" style="width:88px;height:88px"><img src="${img(t.slug)}"></div>
      <div style="flex:1"><p class="t4 sb">${t.title}</p><p class="t5 sec">Kupljeno ${d}</p>
      <div class="row" style="margin-top:8px"><span class="t6 sec">Materijali u pripremi</span><span class="btn s sm">Otvori</span></div></div>
    </div>`).join('')}
  </div>
  <div class="grey" style="margin-top:8px;padding:24px">
    <p class="t4 sb">Kako se vraćaš ovde</p>
    <p class="t5 sec" style="margin-top:4px">Na bilo kom uređaju upiši isti email. Stiže ti novi link, bez lozinke.</p>
    <p class="t5" style="margin-top:12px"><span class="btn t">Pošalji mi link ponovo ${ic('chevR', 16)}</span></p>
  </div>
  <div style="padding:0 24px">${['Računi', 'Promeni email', 'Odjavi se'].map((t) => `<div class="row t4" style="height:52px;border-bottom:1px solid #D2D2D7"><span>${t}</span>${ic('chevR', 18, 'style="color:#AEAEB2"')}</div>`).join('')}</div>
</div></div>`;

const email = () => `<div class="sA" style="width:600px;height:860px;background:#F5F5F7;overflow:hidden">
  <div style="padding:16px 32px;border-bottom:1px solid #D2D2D7;background:#fff" class="t5"><p><span class="sec">Od:</span> Izazovi avanturu</p><p><span class="sec">Tema:</span> <span class="sb">Tvoj blueprint: Rosa Khutor</span></p></div>
  <div style="background:#fff;margin:24px 32px;border-radius:18px;overflow:hidden">
    <div style="padding:32px 40px 0"><span class="wm">Izazovi avanturu</span></div>
    <div style="padding:24px 40px 0"><div style="height:200px;border-radius:10px;overflow:hidden"><img src="${img(R.slug, 'gallery-1')}" style="width:100%;height:100%;object-fit:cover"></div></div>
    <div style="padding:32px 40px 40px">
      <h1 class="t2">Blueprint je tvoj.</h1>
      <p class="t4 sec" style="margin-top:16px">Hvala ti. Dugme ispod otvara tvoja putovanja, bez lozinke. Link važi 24 sata, a posle toga samo upiši email na sajtu i stiže novi.</p>
      <span class="btn p" style="margin-top:24px">Otvori moja putovanja</span>
      <div style="margin-top:32px" class="t5">
        ${[['Rosa Khutor · blueprint', eur(49)], ['Akcija do 3. januara', `−${eur(20)}`]].map(([a, b]) => `<div class="row" style="padding:8px 0;border-top:1px solid #D2D2D7"><span class="sec">${a}</span><span class="num">${b}</span></div>`).join('')}
        <div class="row t4 sb" style="padding:8px 0;border-top:1px solid #1D1D1F"><span>Ukupno</span><span class="num">${eur(29)}</span></div>
        <p class="t6 sec" style="margin-top:8px">Porudžbina IA-00417 · 4.${nb}12.${nb}2026.</p>
      </div>
    </div>
  </div>
  <p class="t6 sec" style="padding:0 72px;text-align:center">Pitanja? Samo odgovori na ovaj mejl. · Izazovi avanturu, Beograd</p>
</div>`;

const day = () => `<div class="sA scr grey"><div style="padding-top:54px">
  <div class="row" style="height:52px;padding:0 12px"><span class="t4" style="display:flex;align-items:center">${ic('chevL', 24)} ${R.title}</span><span class="ib">${ic('list', 22)}</span></div>
  <div style="padding:0 24px"><div class="prog" style="justify-content:flex-start;gap:4px">${Array.from({ length: 8 }, (_, i) => `<i style="flex:1" class="${i < 3 ? 'on' : ''}"></i>`).join('')}</div>
  <p class="t6 sec" style="margin-top:8px">Dan 3 od 8</p></div>
  <div style="position:relative;margin:32px 16px 0;height:612px">
    <div class="card" style="position:absolute;inset:0;transform-origin:50% 0;transform:translateY(-24px) scale(.88);background:#fff;box-shadow:0 0 0 1px #D2D2D7"></div>
    <div class="card" style="position:absolute;inset:0;transform-origin:50% 0;transform:translateY(-12px) scale(.94);box-shadow:0 0 0 1px #D2D2D7"></div>
    <div class="card" style="position:absolute;inset:0">
      <div style="height:136px;overflow:hidden"><img src="${img(R.slug, 'gallery-2')}" style="width:100%;height:100%;object-fit:cover"></div>
      <div style="padding:16px 24px">
        <h2 class="t2">Gazprom Laura</h2>
        <p class="t5 sec">Utorak · skijanje ceo dan</p>
        <div class="row" style="margin-top:16px;background:#F5F5F7;border-radius:10px;padding:12px 16px;justify-content:flex-start;gap:12px">
          ${ic('bus', 22)}<div><p class="t5 sb">Estosadok → Laura</p><p class="t6 sec">Autobus · 15${nb}min · 9${nb}km</p></div></div>
        <p class="t5 sb" style="margin-top:16px">Mesta</p>
        ${['Kabinska žičara, polazak 9:00', 'Plave staze na vrhu za zagrevanje', 'Ručak u restoranu na pola staze'].map((t, i) => `<div class="row t5" style="justify-content:flex-start;gap:12px;padding:8px 0;border-top:${i ? '1px solid #E8E8ED' : '0'}"><span class="pin" style="width:24px;height:24px;font-size:12px;box-shadow:none">${i + 1}</span>${t}</div>`).join('')}
        <p class="t5 sb" style="margin-top:8px">Troškovi dana</p>
        ${[['Ski pas, 1 dan', 34], ['Autobus, oba smera', 2], ['Ručak', 15]].map(([a, b]) => `<div class="row t5" style="padding:4px 0"><span class="sec">${a}</span><span class="num">${eur(b)}</span></div>`).join('')}
        <div class="row t5 sb" style="padding:4px 0;border-top:1px solid #D2D2D7;margin-top:4px"><span>Ukupno</span><span class="num">${eur(51)}</span></div>
      </div>
    </div>
  </div>
  <div class="row" style="padding:16px 24px 0"><span class="btn s sm">${ic('chevL', 16)} Dan 2</span><span class="btn s sm">Dan 4 ${ic('chevR', 16)}</span></div>
</div></div>`;

const mapSvg = (w, h, { land = '#F2F1EE', road = '#fff', line = '#1D1D1F', water = '#DCE6EE', contour = null } = {}) => `
<svg width="${w}" height="${h}" viewBox="0 0 390 520" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0">
 <rect width="390" height="520" fill="${land}"/>
 <path d="M0 250 C40 270 70 330 50 390 S30 470 60 520 L0 520Z" fill="${water}"/>
 ${contour || ''}
 <path d="M-10 130 C80 150 140 120 220 160 S330 170 400 150" stroke="${road}" stroke-width="6" fill="none"/>
 <path d="M60 520 C90 420 120 360 150 300 S200 220 260 200 S330 120 360 60" stroke="${road}" stroke-width="5" fill="none"/>
 <path d="M80 370 C100 340 125 320 140 290 C160 250 195 222 230 205 C262 192 300 180 315 130" stroke="${line}" stroke-width="3" fill="none" stroke-linecap="round"/>
 <path d="M230 205 C245 235 265 255 290 265" stroke="${line}" stroke-width="3" fill="none" stroke-dasharray="2 6" stroke-linecap="round"/>
</svg>`;
const pins = [[80, 370], [140, 290], [230, 205], [290, 265], [315, 130]];
const places = [['Aerodrom Soči', 'Dan 1 · dolazak, voz Lastočka'], ['Estosadok', 'Dani 1–8 · smeštaj'], ['Rosa Khutor', 'Dan 2 · ski centar'], ['Gazprom Laura', 'Dan 3 · ski centar'], ['Krasnaja Poljana', 'Dan 5 · ski centar']];

const map = () => `<div class="sA scr">
  <div style="position:absolute;inset:0;height:520px">${mapSvg(390, 520)}
   ${pins.map(([x, y], i) => `<div class="pin" style="position:absolute;left:${x - 14}px;top:${y - 14}px;${i === 3 ? 'transform:scale(1.25)' : ''}">${i + 1}</div>`).join('')}
  </div>
  <div style="position:absolute;top:58px;left:16px;width:44px;height:44px;border-radius:22px;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 1px rgba(0,0,0,.08)">${ic('chevL', 22)}</div>
  <div style="position:absolute;left:0;right:0;top:440px;bottom:0;background:#fff;border-radius:18px 18px 0 0;padding:8px 24px 0;box-shadow:0 -1px 0 rgba(0,0,0,.08)">
    <div style="width:36px;height:5px;border-radius:3px;background:#D2D2D7;margin:0 auto 16px"></div>
    <div class="row"><h3 class="t3">Ruta · ${R.days}${nb}dana</h3><span class="t5 sec num">64${nb}km</span></div>
    ${places.map((p, i) => `<div class="row" style="justify-content:flex-start;gap:16px;padding:10px 0;border-top:${i ? '1px solid #E8E8ED' : '0'};margin-top:${i ? 0 : 8}px"><span class="pin" style="box-shadow:none;${i === 3 ? '' : 'background:#fff;color:#1D1D1F;box-shadow:inset 0 0 0 1.5px #1D1D1F'}">${i + 1}</span><div><p class="t4 ${i === 3 ? 'sb' : ''}">${p[0]}</p><p class="t6 sec">${p[1]}</p></div></div>`).join('')}
  </div>
</div>`;

const chapters = [['00:00', 'Zašto online'], ['01:12', 'Gde se kupuje pas'], ['03:40', 'Popusti za više dana'], ['06:05', 'Iznajmljivanje opreme']];
const video = () => `<div class="sA scr"><div style="padding-top:54px">
  <div style="position:relative;height:220px;background:#000">
    <img src="${img(R.slug, 'gallery-3')}" style="width:100%;height:100%;object-fit:cover;opacity:.85">
    <div style="position:absolute;left:50%;top:50%;margin:-28px 0 0 -28px;width:56px;height:56px;border-radius:28px;background:rgba(255,255,255,.9);display:flex;align-items:center;justify-content:center;color:#1D1D1F">${ic('play', 26, 'fill="currentColor"')}</div>
    <div style="position:absolute;left:16px;right:16px;bottom:12px;color:#fff" class="t6 num"><div style="height:3px;background:rgba(255,255,255,.35);border-radius:2px"><div style="width:27%;height:100%;background:#fff;border-radius:2px"></div></div><div class="row" style="margin-top:6px"><span>02:14</span><span>08:20</span></div></div>
  </div>
  <div style="padding:24px">
    <p class="t6 sec">Lekcija 4 od 9 · 8${nb}min</p>
    <h2 class="t3" style="margin-top:4px">Kako da kupiš ski pas online</h2>
    <p class="t5 sb" style="margin-top:24px;margin-bottom:8px">Poglavlja</p>
    ${chapters.map((c, i) => `<div class="row t4" style="justify-content:flex-start;gap:16px;padding:10px 0 10px ${i === 1 ? 12 : 0}px;border-top:1px solid #E8E8ED;${i === 1 ? 'box-shadow:inset 2px 0 0 #1D1D1F' : ''}"><span class="t5 sec num" style="width:48px">${c[0]}</span><span class="${i === 1 ? 'sb' : ''}">${c[1]}</span></div>`).join('')}
    <p class="t5 sb" style="margin-top:24px;margin-bottom:8px">Uz lekciju</p>
    ${[['Budžet tabela', 'Google Sheets'], ['Cene ski pasova 2026', 'PDF · 1 strana']].map((m) => `<div class="row" style="padding:10px 0;border-top:1px solid #E8E8ED"><div><p class="t4">${m[0]}</p><p class="t6 sec">${m[1]}</p></div>${ic('download', 22)}</div>`).join('')}
  </div>
</div></div>`;

const tile = (inner) => `<div class="sA" style="width:390px;height:236px;overflow:hidden;position:relative">${inner}</div>`;
const states = {
  empty: () => tile(`<div style="padding:40px 32px;text-align:center">${ic('map', 32, 'style="color:#6E6E73"')}<p class="t4 sb" style="margin-top:12px">Još nemaš putovanja.</p><p class="t5 sec">Kad kupiš blueprint, ovde te čeka.</p><span class="btn s sm" style="margin-top:16px">Pogledaj putovanja</span></div>`),
  loading: () => tile(`<div style="padding:32px 24px">${[0, 1].map(() => `<div style="display:flex;gap:16px;margin-bottom:24px"><div class="skel" style="width:72px;height:72px;border-radius:10px"></div><div style="flex:1;padding-top:8px"><div class="skel" style="height:16px;width:60%"></div><div class="skel" style="height:12px;width:40%;margin-top:12px"></div></div></div>`).join('')}</div>`),
  error: () => tile(`<div style="padding:24px"><div class="skel" style="height:140px;border-radius:18px;background:#F5F5F7"></div></div><div style="position:absolute;left:16px;right:16px;bottom:16px;background:#1D1D1F;color:#fff;border-radius:14px;padding:12px 16px;display:flex;align-items:center;gap:12px" class="t5">${ic('wifiOff', 20)}<span style="flex:1">Veza je pukla. Ništa nije naplaćeno.</span><span class="sb">Ponovi</span></div>`),
  nf: () => tile(`<div style="padding:40px 32px"><p class="t6 sec num">404</p><p class="t3" style="margin-top:4px">Ova staza ne postoji.</p><p class="t5 sec" style="margin-top:4px">Link je možda star. Sva putovanja su na početnoj.</p><p style="margin-top:16px"><span class="btn t t5">Na početnu ${ic('chevR', 16)}</span></p></div>`),
};

const components = () => `
  <div><div class="lab">Dugmad · samo primarno nosi akcenat</div>
   <div class="stack"><div class="hrow"><span class="btn p">Kupi blueprint</span><span class="btn s">Pogledaj</span></div><span class="btn t t4">Šta je u paketu ${ic('chevR', 16)}</span></div></div>
  <div><div class="lab">Polje za unos · podrazumevano, fokus, greška</div>
   <div class="stack" style="align-items:stretch"><div class="inp"><span class="ph">tvoj@email.com</span></div><div class="inp f">ti@primer.rs<span class="caret"></span></div><div><div class="inp e">ti@primer</div><p class="err">${ic('alert', 16)} Proveri email adresu.</p></div></div></div>
  <div><div class="lab">Cena · redovna i akcijska</div>
   <div class="hrow" style="gap:24px;align-items:baseline"><span class="t3 num">${eur(39)}</span><span><span class="t3 num">${eur(29)}</span> <s class="t4 sec num">${eur(49)}</s></span></div><p class="t6 sec" style="margin-top:4px">Akcija do 3.${nb}januara · tabelarne cifre</p></div>
  <div><div class="lab">Oznake i podaci</div><div class="hrow">${R.stats.slice(0, 3).map((s) => `<span class="tag">${ic(s[0], 16)}<span class="num">${s[1]}</span></span>`).join('')}</div></div>`;

module.exports = {
  key: 'A', name: 'Svetli editorijal', cls: 'sA', css,
  titleHtml: `<span class="t1" style="font-size:48px">Svetli editorijal</span>`,
  mood: 'Kao apple.com: belo, mirno, fotografija nosi boju. Tipografija i razmak rade posao, a rđasta boja se pojavljuje samo tamo gde kupuješ.',
  pageSheet: '', pageScreens: 'grey',
  fontLabel: `Geist, varijabilni (zamena za SF Pro) · −0,022${nb}em na 17${nb}px · telefon / desktop`,
  colors: [
    { role: 'Pozadina', hex: '#FFFFFF', note: 'osnova' },
    { role: 'Površina', hex: '#F5F5F7', note: 'poglavlja' },
    { role: 'Tekst', hex: '#1D1D1F', on: '#FFFFFF', onLabel: 'na beloj' },
    { role: 'Sekundarni tekst', hex: '#6E6E73', on: '#FFFFFF', onLabel: 'na beloj' },
    { role: 'Linija', hex: '#D2D2D7', note: 'dekorativno' },
    { role: 'Akcenat · rđa', hex: '#B4441B', on: '#FFFFFF', onLabel: 'beli tekst' },
  ],
  scale: [
    { px: '48 / 80', spec: '600 · 1,05', html: `<p class="t1">Kreni našim stopama.</p>` },
    { px: '32 / 48', spec: '600 · 1,13', html: `<p class="t2">Do 10× manje para.</p>` },
    { px: '24 / 28', spec: '600 · 1,17', html: `<p class="t3">Šta dobijaš</p>` },
    { px: '17', spec: '400 · 1,47', html: `<p class="t4">Gde se spava i koliko košta. Đorđe je proverio svaku žičaru i ćevabdžinicu.</p>` },
    { px: '14', spec: '400 · 1,43', html: `<p class="t5 sec">Akcija važi do 3.${nb}januara 2027.</p>` },
    { px: '12', spec: '400 · 1,33', html: `<p class="t6 sec">Krasnodar, Rusija · 8${nb}dana · 2.320${nb}m</p>` },
  ],
  radii: [[18, '18 px', 'kartice'], [40, 'pun', 'dugmad'], [10, '10 px', 'unutra']],
  components,
  screens: { home, trip, checkout, desktop, success, account, email, day, map, video, states },
  ph: { home: {}, trip: {}, checkout: {}, success: {}, account: {}, day: { bg: '#F5F5F7' }, map: {}, video: {} },
  cap: {
    home: 'Bela scena, susedne kartice 0,86 i blago zakrenute. Naslov iznad, ne na fotografiji.',
    trip: 'Lepljiva lokalna traka 52 px „Rosa Khutor · 29 € · Kupi". Poglavlja se smenjuju belo / sivo.',
    checkout: 'Kao torba u Apple Store-u: stavka, ukupno, jedno polje, jedno rđasto dugme.',
    desktop: 'Pet kartica, ±2 na 0,74. Statistika i cena u jednom redu ispod.',
    success: 'Jedna poruka, jedan sledeći korak.', account: 'Bez kartica: redovi i linije, kao Podešavanja.',
    email: 'Belo telo, ista rđasta CTA, račun u redovima.',
    day: 'Kartice dana naslagane; ispod je dan 4.', map: 'Mapa u tonovima sive, ruta crnom, aktivna tačka veća.', video: 'Poglavlja kao lista, aktivno označeno linijom.',
    states: { empty: 'Prazno stanje', loading: 'Učitavanje', error: 'Greška (toast)', nf: '404' },
  },
  notes: {
    now: [
      ['Naslov iznad kartice', 'Ime putovanja je tipografija, ne tekst preko fotografije. Fotografija ostaje čista.'],
      ['Jedno rđasto dugme po ekranu', 'Sve ostalo je crno ili sivo. Oko odmah zna gde se kupuje.'],
      ['Materijal samo na traci', 'Zamućenje 20 px postoji samo na lepljivoj lokalnoj traci, nigde drugde.'],
      ['Poređenje kao grafikon', 'Dve trake umesto tabele: 2.400 € naspram 549 € se vidi pre čitanja.'],
    ],
    desk: [
      ['Širina sadržaja 1024 px', 'Navigacija i red sa cenom poravnati na istu kolonu.'],
      ['Naslov 80 px', 'Jedini put da tip ide do kraja skale.'],
      ['±2 kartice prigušene', 'Opacitet 0,7 umesto zamagljenja, da ostane belo i čisto.'],
    ],
  },
};
