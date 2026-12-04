const { nb, eur, trips, R, img, ic, topo } = require('./common');
const A = require('./a'), B = require('./b'), Cc = require('./c');

const css = `
.cv-t{font-size:64px;line-height:1.02;font-weight:600;letter-spacing:-.03em;text-wrap:balance}
.cv-s{font-size:20px;line-height:1.35;color:var(--c2);margin-top:16px;letter-spacing:-.015em;max-width:420px}
.toc{margin-top:40px;width:420px}
.toc div{display:flex;justify-content:space-between;padding:8px 0;border-top:1px solid var(--rule);font-size:14px}
.toc div span:last-child{color:var(--c2)}
.vt{display:grid;grid-template-columns:1fr 1fr;column-gap:48px;margin-top:16px}
.vt .r{display:flex;gap:8px;padding:7px 0;border-top:1px solid var(--rule);font-size:12px;line-height:16px}
.vt .r svg{flex:none;margin-top:0}
.vt .r b{font-weight:600}
.cmpT{width:100%;border-collapse:collapse;margin-top:24px;font-size:12px;line-height:16px;letter-spacing:0}
.cmpT th,.cmpT td{text-align:left;vertical-align:top;padding:8px 16px 8px 0;border-top:1px solid var(--rule)}
.cmpT th{font-weight:600;color:var(--c1);width:148px}
.cmpT thead td{border-top:0;padding-bottom:12px}
.cmpT td{color:#3A3A3C}
.sty{display:flex;gap:4px;margin-bottom:8px}.sty i{width:20px;height:20px;border-radius:4px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)}
.sty-n{font-size:14px;font-weight:600;color:var(--c1)}
.rec{display:grid;grid-template-columns:300px 1fr;gap:48px;margin-top:24px}
.rec h3{font-size:14px;line-height:20px;font-weight:600;margin-top:16px}
.rec p{font-size:12px;line-height:16px;color:var(--c2);letter-spacing:0}
.rec .k{display:flex;gap:12px;padding:12px 0;border-top:1px solid var(--rule)}
.rec .k b{display:block;font-size:14px;line-height:20px;color:var(--c1);font-weight:600}
.rec .k>span{font-size:12px;font-weight:600;width:16px;flex:none;line-height:20px}
.inv{display:grid;grid-template-columns:3fr 1fr;gap:40px;margin-top:20px}
.inv .cols{column-count:3;column-gap:32px}
.inv .g{break-inside:avoid;margin-bottom:12px}
.inv h4{font-size:12px;line-height:16px;font-weight:600;padding-bottom:4px;margin-bottom:4px;border-bottom:1px solid var(--c1)}
.inv li{list-style:none;display:flex;gap:8px;font-size:12px;line-height:18px;color:#3A3A3C;letter-spacing:0}
.inv li i{width:9px;height:9px;border:1px solid #1D1D1F;border-radius:2px;flex:none;margin-top:4.5px}
.inv li i.on{background:#1D1D1F}
.inv .hd2{font-size:14px;font-weight:600;margin-bottom:12px;display:flex;justify-content:space-between;align-items:baseline}
.inv .hd2 span{font-size:12px;font-weight:400;color:var(--c2)}
.hy .mn{font-family:'IBM Plex Mono';font-size:12px;line-height:16px;letter-spacing:.06em;text-transform:uppercase}
`;

function cover(page, phone, styles, n) {
  const toc = [['Vibe-coded ili profesionalno', '02'], ['A · Svetli editorijal', '03'], ['B · Tamni prostorni', '08'], ['C · Ekspedicioni papir', '13'], ['Poređenje i preporuka', '18'], ['Inventar komponenti', '20']];
  const body = `<div style="display:flex;justify-content:space-between;margin-top:56px">
   <div>
     <h1 class="cv-t">Tri stilska pravca</h1>
     <p class="cv-s">Za prodavnicu blueprintova putovanja i buduću platformu sa materijalima. Svaki pravac je nacrtan na istim ekranima, sa pravim sadržajem.</p>
     <div class="toc">${toc.map((t) => `<div><span>${t[0]}</span><span class="num">${t[1]}</span></div>`).join('')}</div>
   </div>
   <div style="display:flex;gap:16px;margin-top:8px">
     ${styles.map((S) => phone(S.screens.home(), { s: 0.4, ...S.ph.home, label: `${S.key} · ${S.name}` })).join('')}
   </div></div>
   <div style="position:absolute;left:48px;right:48px;bottom:72px;display:grid;grid-template-columns:repeat(3,1fr);gap:48px;font-size:12px;line-height:16px;color:var(--c2);letter-spacing:0">
     <p><b style="color:var(--c1);display:block;font-size:14px;line-height:20px">Kako se čita</b>Za svaki pravac: stilski list, telefon, desktop, ekrani posle kupovine i platforma koja dolazi kasnije.</p>
     <p><b style="color:var(--c1);display:block;font-size:14px;line-height:20px">Fotografije su privremene</b>Ilustracije iz projekta stoje umesto snimaka iz emisije. Prave fotografije će promeniti utisak, najviše u pravcima A i B.</p>
     <p><b style="color:var(--c1);display:block;font-size:14px;line-height:20px">Sadržaj je pravi</b>Cene, dani i statistika su iz baze putovanja. Raspored dana i troškovi u „Kasnije" su primer.</p>
   </div>`;
  return page('', '<b>Izazovi avanturu</b> · za art direktora', 'Verzija 1 · 4. decembar 2026.', '', body, n);
}

const slop = () => `<div style="width:960px;height:520px;position:relative;overflow:hidden;font-family:Geist;color:#fff;background:linear-gradient(135deg,#4C1D95 0%,#4F46E5 45%,#DB2777 100%)">
  <div style="position:absolute;width:520px;height:520px;border-radius:50%;background:#A855F7;filter:blur(120px);opacity:.6;left:-120px;top:-160px"></div>
  <div style="position:relative;display:flex;justify-content:space-between;align-items:center;padding:24px 40px">
    <span style="font-weight:800;font-size:22px;display:flex;gap:8px;align-items:center">${ic('sparkle', 22)} TravelAI</span>
    <span style="display:flex;gap:28px;font-size:15px;opacity:.85"><span>Funkcije</span><span>Cene</span><span>Blog</span></span>
    <span style="padding:10px 18px;border-radius:12px;background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.3);font-size:15px">Prijavi se</span></div>
  <div style="position:relative;text-align:center;margin-top:28px">
    <span style="display:inline-flex;gap:6px;align-items:center;padding:6px 14px;border-radius:999px;background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.35);font-size:13px">${ic('sparkle', 14)} Novo · Pokreće ga AI</span>
    <h1 style="font-size:58px;line-height:1.05;font-weight:800;letter-spacing:-.03em;margin-top:18px;background:linear-gradient(90deg,#fff,#F0ABFC,#93C5FD);-webkit-background-clip:text;background-clip:text;color:transparent">Otkrij svoju sledeću<br>nezaboravnu avanturu</h1>
    <p style="font-size:18px;opacity:.85;margin-top:14px">Revolucionarna platforma koja menja način na koji putuješ.</p>
    <div style="display:flex;gap:14px;justify-content:center;margin-top:24px">
      <span style="padding:14px 26px;border-radius:14px;background:linear-gradient(90deg,#EC4899,#8B5CF6);font-weight:700;box-shadow:0 0 40px rgba(236,72,153,.8)">Započni besplatno</span>
      <span style="padding:14px 26px;border-radius:14px;border:1px solid rgba(255,255,255,.5)">Saznaj više →</span></div>
  </div>
  <div style="position:relative;display:flex;gap:20px;justify-content:center;margin-top:36px">
    ${[['sparkle', 'Brzo'], ['refresh', 'Sigurno'], ['check', 'Jednostavno']].map(([i, t]) => `<div style="width:240px;padding:20px;border-radius:20px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);box-shadow:0 20px 40px rgba(0,0,0,.25)"><span style="display:inline-flex;width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#F472B6,#818CF8);align-items:center;justify-content:center">${ic(i, 20)}</span><p style="font-weight:700;margin-top:12px">${t}</p><p style="font-size:13px;opacity:.75">Lorem ipsum tekst koji ne kaže ništa konkretno.</p></div>`).join('')}
  </div></div>`;

const pro = () => `<div class="sA" style="width:960px;height:520px;position:relative;overflow:hidden">
  <div class="row" style="height:56px;padding:0 48px;border-bottom:1px solid #E8E8ED"><span class="wm">Izazovi avanturu</span><span class="t5" style="display:flex;gap:32px"><span>Putovanja</span><span class="sec">Kako radi</span></span><span>${ic('user', 20)}</span></div>
  <div style="display:flex;gap:56px;padding:56px 48px 0">
    <div style="flex:1;padding-top:24px">
      <p class="t5 sec">5 putovanja iz emisije</p>
      <h1 class="d2" style="margin-top:8px">Isto putovanje.<br>Do 10× manje para.</h1>
      <p class="t4 sec" style="margin-top:16px;max-width:400px">Ruta, snimci i budžet iz naše epizode. Rosa Khutor: ${eur(549)} sam, umesto ${eur(2400)} preko agencije.</p>
      <div style="display:flex;gap:24px;align-items:center;margin-top:32px"><span class="btn p">Pogledaj putovanja</span><span class="btn t">Kako radi ${ic('chevR', 16)}</span></div>
    </div>
    <div style="width:300px;height:400px;border-radius:18px;overflow:hidden;flex:none"><img src="${img(R.slug)}" style="width:100%;height:100%;object-fit:cover"></div>
  </div></div>`;

function vibe(page, frame, n) {
  const rows = [
    ['Ljubičasto-plavi gradijent preko svega', 'Boju nosi fotografija. Podloga je bela, crna ili papir.'],
    ['Gradijent u tekstu naslova', 'Naslov u jednoj boji. Snaga dolazi iz veličine i razmaka.'],
    ['Emoji i nasumične ikonice', 'Jedan ručno crtan set, potez 1,5 px, ista mreža.'],
    ['Sjaj oko dugmadi i mrlje svetla u pozadini', 'Bez sjaja. Dugme se ističe bojom, ne efektom.'],
    ['Staklo i senka na svakoj kartici', 'Staklo samo na plutajućim kontrolama. Linije umesto senki.'],
    ['Bedž-pilula iznad naslova („Novo · AI")', 'Bez bedževa. Ako je nešto novo, kaže se rečenicom.'],
    ['Tri iste kartice „Brzo / Sigurno / Jednostavno"', 'Konkretan broj: 2.400 € naspram 549 €.'],
    ['Akcenat svuda, 9+ veličina fonta, razmaci od oka', 'Jedan akcenat samo na glavnoj akciji, 6 veličina, mreža 8 px.'],
    ['Prazne fraze („revolucionarna platforma")', 'Kratko, na „ti": „Kreni našim stopama."'],
  ];
  const x = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6E6E73" stroke-width="1.5" stroke-linecap="round"><path d="M7 7l10 10M17 7 7 17"/></svg>`;
  const v = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1D1D1F" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>`;
  const body = `<div class="prow" style="gap:48px;margin-top:20px">
    ${frame(slop(), { w: 960, h: 520, s: 0.5, radius: 6, label: 'Vibe-coded', note: 'Prepoznaje se za sekundu: šablon, ne putovanje.' })}
    ${frame(pro(), { w: 960, h: 520, s: 0.5, radius: 6, label: 'Profesionalno', note: 'Jedna poruka, jedna fotografija, jedan broj, jedno dugme.' })}
  </div>
  <div class="vt">${rows.map((r) => `<div class="r">${x}<span>${r[0]}</span></div><div class="r">${v}<span>${r[1]}</span></div>`).join('')}</div>`;
  return page('', '<b>Uvod</b>', 'Šta izbegavamo', 'Kako izgleda vibe-coded sajt, a kako profesionalni', body, n);
}

function compare(page, n) {
  const sw = [['#FFFFFF', '#F5F5F7', '#1D1D1F', '#B4441B'], ['#000000', '#1C1C1E', '#F5F5F7', '#F2B35B'], ['#F4F1EA', '#D9D2C3', '#22211E', '#9A3B1E']];
  const names = [['A · Svetli editorijal', 'Geist'], ['B · Tamni prostorni', 'Onest'], ['C · Ekspedicioni papir', 'Source Serif 4 + IBM Plex']];
  const rows = [
    ['Osećaj', 'Mirno, premium, pouzdano. Kao prodavnica kojoj veruješ karticu.', 'Filmski, noćni, prostorni. Nastavak atmosfere epizoda.', 'Terenski, ručni, avanturistički. Kao beležnica sa puta.'],
    ['Najjači ekran', 'Stranica putovanja i kupovina.', 'Početna vrteška i video lekcije.', 'Dan po dan i mapa rute.'],
    ['Rizik', 'Može da deluje hladno ili generički ako fotografije nisu jake.', 'Zamućenje je skupo na slabijim Android telefonima. Tamni mejl se lomi u nekim klijentima. Lako postane tehnološki demo.', 'Lako sklizne u „rustično". Tri fonta otežavaju stranicu. Mono 12 px je na granici čitljivosti.'],
    ['Za koga', 'Najšira publika: kupuje sa telefona, dolazi iz YouTube opisa.', 'Gledaoci koji dolaze zbog atmosfere, večernje gledanje na telefonu.', 'Planeri koji čitaju svaki detalj i štampaju rutu.'],
    ['Trošak izrade (procena)', 'Najniži. Standardne komponente, jedan font. Osnova ×1.', 'Srednji do visok. 3D vrteška, isečak, testiranje performansi i mejlova. Oko ×1,4.', 'Srednji. SVG rute i izohipse po putovanju, tri fonta. Oko ×1,3.'],
    ['Pristupačnost', 'Svi tekstovi iznad 5:1. Najlakše za WCAG AA.', 'Dobar kontrast, ali staklo traži zatamnjenje; poštovati „Smanji providnost" i „Smanji pokret".', 'Dobar kontrast. Paziti na veličinu mono teksta i fotografije ispod linija.'],
    ['Odnos prema art-direction.md', 'Odstupa: svetla podloga, Geist umesto Inter-a, rđa umesto #FF7A1A.', 'Najbliži: coverflow, isečak sa brojačem, stakleni pill-ovi. Staklo je suženo.', 'Odstupa najviše: papir, serif, ravna vrteška.'],
    ['Kako stari', 'Najsporije. Apple jezik je stabilan već deset godina.', 'Vezan za visionOS trend; za 2–3 godine može delovati datirano.', 'Bezvremenski, ako se drži discipline linija i fotografije.'],
  ];
  const body = `<table class="cmpT"><thead><tr><td></td>${names.map((nm, i) => `<td><div class="sty">${sw[i].map((c) => `<i style="background:${c}"></i>`).join('')}</div><div class="sty-n">${nm[0]}</div><div style="color:var(--c2)">${nm[1]}</div></td>`).join('')}</tr></thead>
   <tbody>${rows.map((r) => `<tr><th>${r[0]}</th>${r.slice(1).map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  return page('', '<b>Odluka</b>', 'Poređenje', 'Poređenje tri pravca', body, n);
}

// Hibrid: A osnova + C sloj podataka i rđasta ruta
const RA = '#B4441B';
function routeA(w, h) {
  const pts = [[0.14, 0.8], [0.34, 0.6], [0.55, 0.64], [0.72, 0.4], [0.88, 0.22]].map(([a, b]) => [a * w, b * h]);
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; d += ` C${x0 + (x1 - x0) * 0.5} ${y0 - 18},${x1 - (x1 - x0) * 0.4} ${y1 + 14},${x1} ${y1}`; }
  return `<svg width="${w}" height="${h}" style="position:absolute;inset:0">${topo(w, h, { cx: 0.62, cy: 0.5, n: 7, R: 0.7, seed: 1, stroke: '#FFFFFF', op: 0.22 })}<path d="${d}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/><path d="${d}" fill="none" stroke="${RA}" stroke-width="2.5" stroke-linecap="round"/>${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#fff" stroke="${RA}" stroke-width="2"/>`).join('')}</svg>`;
}
const hyHome = () => `<div class="sA hy scr"><div style="padding-top:54px">
  <div class="gnav"><span class="wm">Izazovi avanturu</span><span class="ib">${ic('user', 22)}</span></div>
  <div style="padding:16px 24px 0;text-align:center"><p class="mn sec">Ruta 01 / 05 · ${R.coord}</p><h1 class="t1" style="margin-top:8px">${R.title}</h1></div>
  <div class="stage" style="height:408px;margin-top:8px">
    <div class="cc" style="transform:translateX(-280px) rotateY(12deg) scale(.86)"><img src="${img(trips[4].slug)}"></div>
    <div class="cc" style="transform:translateX(280px) rotateY(-12deg) scale(.86)"><img src="${img(trips[1].slug)}"></div>
    <div class="cc"><img src="${img(R.slug)}">${routeA(288, 384)}</div>
  </div>
  <div class="st3" style="margin-top:16px">${[['Visina', `2.320${nb}m`], ['Staze', `77${nb}km`], ['Budžet', `520${nb}€`]].map((s) => `<div><p class="mn sec">${s[0]}</p><p class="t4 sb num">${s[1]}</p></div>`).join('')}</div>
  <div class="row" style="margin:24px 24px 0;padding-top:16px;border-top:1px solid #D2D2D7">
    <div><p><span class="t3 num">${eur(29)}</span> <s class="t5 sec num">${eur(49)}</s></p><p class="mn sec">Do 03.01.</p></div><span class="btn p">Pogledaj</span></div>
</div></div>`;
const hyTrip = () => `<div class="sA hy scr">
  <div class="lnav"><span class="t4 sb">${R.title}</span><span style="display:flex;gap:16px;align-items:center"><span class="t5 num">${eur(29)}</span><span class="btn p sm">Kupi</span></span></div>
  <div style="height:250px;position:relative;overflow:hidden"><img src="${img(R.slug, 'gallery-1')}" style="width:100%;height:100%;object-fit:cover">${routeA(390, 250)}</div>
  <div style="padding:24px 24px 16px"><p class="mn sec">${R.days}${nb}dana · 3 ski centra · ${R.coord}</p><h2 class="t2" style="margin-top:8px">Olimpijske staze iznad Crnog mora.</h2></div>
  <div class="chap grey" style="padding:24px">
    <h3 class="t3">Agencija ili sam?</h3>
    <div class="row t5" style="margin-top:12px"><span class="sec">Agencija</span><span class="sb num">${eur(2400)}</span></div><div class="bar"><i style="width:100%;background:#AEAEB2"></i></div>
    <div class="row t5"><span class="sec">Sam, sa blueprintom</span><span class="sb num">${eur(549)}</span></div><div class="bar" style="margin-bottom:0"><i style="width:22.9%"></i></div>
  </div>
  <div style="padding:24px"><h3 class="t3" style="margin-bottom:8px">Dan po dan</h3>
  ${[['01', 'Soči → Estosadok', 'Voz, 40 min'], ['02', 'Rosa Khutor', 'Ceo dan na stazama'], ['03', 'Gazprom Laura', 'Autobus, 15 min']].map((d) => `<div style="display:flex;gap:16px;padding:10px 0;border-top:1px solid #D2D2D7"><span class="mn sec" style="padding-top:3px">Dan ${d[0]}</span><div><p class="t4 sb">${d[1]}</p><p class="t5 sec">${d[2]}</p></div></div>`).join('')}</div>
</div>`;

function recommend(page, phone, n) {
  const body = `<div class="rec">
   <div>
     <div class="k"><span>A</span><div><b>Osnova: Svetli editorijal</b><p>Najviše poverenja na stranici gde se plaća, najlakši za izradu i pristupačnost, najsporije stari.</p></div></div>
     <div class="k"><span>C</span><div><b>Potpis: mono podaci i rđasta ruta</b><p>Iz C uzimamo samo dve stvari: Plex Mono za dane, koordinate i km, i rutu iscrtanu preko fotografije. To je ono po čemu se sajt pamti.</p></div></div>
     <div class="k"><span>B</span><div><b>Soba za video i materijale</b><p>Plejer i lekcije prelaze u tamni režim iz B. Gledanje je jedino mesto gde tamna soba ima smisla.</p></div></div>
     <h3 style="margin-top:24px">Šta odlučuješ ti</h3>
     ${['Svetla početna (A) ili tamna kao u art-direction.md (B)?', 'Akcenat: rđa #B4441B ili narandžasta #FF7A1A dok ne stignu boje kanala?', 'Font: Geist ili Inter kao u art direkciji?', 'Da li ruta ide na svaku fotografiju ili samo na kartice?'].map((q, i) => `<div class="k" style="padding:8px 0"><span>${i + 1}</span><p style="color:var(--c1)">${q}</p></div>`).join('')}
   </div>
   <div style="display:flex;gap:24px">
     ${phone(hyHome(), { s: 0.52, label: 'Početna · A + C', note: 'Mono red iznad naslova, ruta preko kartice.' })}
     ${phone(hyTrip(), { s: 0.52, label: 'Putovanje · A + C', note: 'Dan po dan sa mono brojevima.' })}
     ${phone(B.screens.video(), { s: 0.52, ...B.ph.video, label: 'Video · B', note: 'Tamna soba samo za gledanje.' })}
   </div></div>`;
  return page('grey', '<b>Odluka</b>', 'Preporuka istraživanja · odluka je tvoja', 'Preporuka: A kao osnova, C kao potpis, B za video', body, n);
}

function inventory(page, n) {
  const now = [
    ['Okvir i navigacija', ['Globalna traka: logo, nalog', 'Lepljiva traka za kupovinu', 'Podnožje: uslovi, privatnost, povraćaj, kontakt, YouTube'], [1, 1, 0]],
    ['Početna', ['Coverflow vrteška: dodir, prevlačenje, tastatura', 'Trake napretka', 'Stat oznake po putovanju', 'Desktop raspored sa 5 kartica', 'Smanjen pokret: vrteška bez 3D'], [1, 1, 1, 1, 0]],
    ['Stranica putovanja', ['Hero i naslov', 'Agencija ili sam', 'Šta dobijaš', 'Ugrađena YouTube epizoda', 'Galerija', 'Pitanja i odgovori', 'Akcijska cena sa rokom'], [1, 1, 1, 0, 0, 0, 1]],
    ['Kupovina', ['Donji list / modal na desktopu', 'Email polje i validacija', 'Prelaz na Lemon Squeezy', 'Uplata uspela', 'Uplata nije prošla', 'Već kupljeno na ovom emailu'], [1, 1, 0, 1, 0, 0]],
    ['Pristup bez lozinke', ['Prijava magic linkom', 'Ekran „Proveri email"', 'Istekao link', 'Moja putovanja', 'Računi, odjava'], [0, 0, 0, 1, 1]],
    ['Email šabloni', ['Potvrda kupovine', 'Magic link', 'Najava: materijali su spremni'], [1, 0, 0]],
    ['Pravne strane', ['Uslovi korišćenja', 'Politika privatnosti', 'Povraćaj novca', 'Obaveštenje o kolačićima', 'Kontakt i podaci o firmi'], [0, 0, 0, 0, 0]],
    ['Stanja', ['404 i 500', 'Učitavanje (skeleti)', 'Prazno stanje', 'Greška i toast', 'Bez interneta'], [1, 1, 1, 1, 0]],
    ['PWA i deljenje', ['Ikonica: maskable 512, apple-touch 180, favicon', 'Splash ekran i manifest', 'OG slike po putovanju, 1200 × 630'], [0, 0, 0]],
    ['Admin', ['Dodavanje i izmena putovanja', 'Fotografije i redosled', 'Cene i akcije', 'Porudžbine i ručni pristup'], [0, 0, 0, 0]],
    ['Dizajn sistem', ['Tokeni: boje, tip, razmak, radijusi', 'Set ikonica (24 kom.)', 'Smernice za fotografije'], [1, 1, 0]],
  ];
  const later = [
    ['Platforma sa materijalima', ['Pregled kupljenog putovanja', 'Dan po dan kartice', 'Mapa rute: tačke, GPX, Google mape', 'Video lekcije sa poglavljima', 'Budžet tabela', 'Lista za pakovanje (čekiranje)', 'PDF za preuzimanje', 'Napredak: završeni dani', 'Čuvanje za offline', 'Pretraga kroz materijale'], [1, 1, 1, 1, 0, 0, 0, 1, 0, 0]],
    ['Admin za materijale', ['Editor dana', 'Otpremanje videa', 'Uvoz GPX tragova'], [0, 0, 0]],
    ['Rast', ['Popust na drugo putovanje', 'Kodovi iz YouTube opisa', 'Engleski jezik', 'Obaveštenje o novoj ruti'], [0, 0, 0, 0]],
  ];
  const g = (list) => list.map(([h, items, on]) => `<div class="g"><h4>${h}</h4><ul>${items.map((t, i) => `<li><i class="${on[i] ? 'on' : ''}"></i>${t}</li>`).join('')}</ul></div>`).join('');
  const cnt = (l) => l.reduce((a, x) => a + x[1].length, 0);
  const body = `<div class="inv">
    <div><div class="hd2">Sada · lansiranje prodavnice <span>${cnt(now)} stavki</span></div><div class="cols">${g(now)}</div></div>
    <div><div class="hd2">Kasnije · platforma <span>${cnt(later)} stavki</span></div>${g(later)}
      <div style="margin-top:24px;font-size:12px;line-height:18px;color:var(--c2)"><div style="display:flex;gap:8px;align-items:center"><i style="width:9px;height:9px;background:#1D1D1F;border-radius:2px;display:inline-block"></i> nacrtano u ovom dokumentu</div><div style="display:flex;gap:8px;align-items:center"><i style="width:9px;height:9px;border:1px solid #1D1D1F;border-radius:2px;display:inline-block"></i> treba dizajn kad izaberemo pravac</div></div>
    </div></div>`;
  return page('', '<b>Plan</b>', 'Inventar komponenti', 'Sve što sajt treba: sada i kasnije', body, n);
}

module.exports = { css, cover, vibe, compare, recommend, inventory };
