// Zajednički delovi: podaci, ikonice, okviri, formatiranje.
const nb = '&nbsp;';
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const eur = (n) => `${fmt(n)}${nb}€`;

const trips = [
  { slug: 'rosa-khutor', title: 'Rosa Khutor', region: 'Krasnodar', country: 'Rusija', date: `8${nb}dana · 3 ski centra`, days: 8,
    summary: 'Skijanje na olimpijskim stazama iznad Crnog mora, za manje od cene jednog vikenda u Alpima.',
    includes: ['Ruta za 8 dana sa mapama (GPX)', 'Spisak smeštaja sa cenama i kontaktima', 'Vodič za ski pasove i iznajmljivanje opreme', 'Neobjavljeni snimci sa staza', 'Budžet tabela (Google Sheets)'],
    agency: 2400, diy: 520, price: 49, sale: 29, coord: '43.6°N 40.3°E',
    stats: [['altitude', `2.320${nb}m`, 'Najviša tačka'], ['temp', `−12${nb}°C`, 'Prosečna temp.'], ['snow', `77${nb}km`, 'Staze'], ['budget', `520${nb}€`, 'Budžet sam']] },
  { slug: 'stara-planina', title: 'Stara planina', region: 'Istočna Srbija', country: 'Srbija', date: `4${nb}dana · Babin zub i Midžor`, days: 4,
    agency: 380, diy: 90, price: 29, sale: null, coord: '43.4°N 22.6°E',
    stats: [['altitude', `2.169${nb}m`, 'Najviša tačka'], ['distance', `54${nb}km`, 'Pešačenje'], ['days', `4${nb}dana`, 'Trajanje'], ['budget', `90${nb}€`, 'Budžet sam']] },
  { slug: 'balkanski-road-trip', title: 'Durmitor i Sutjeska', region: 'BiH · Crna Gora', country: 'Balkan', date: `9${nb}dana · 2 zemlje`, days: 9,
    agency: 1400, diy: 320, price: 39, sale: null, coord: '43.1°N 19.0°E',
    stats: [['distance', `1.240${nb}km`, 'Kilometraža'], ['countries', `2${nb}zemlje`, 'Zemlje'], ['days', `9${nb}dana`, 'Trajanje'], ['budget', `320${nb}€`, 'Budžet sam']] },
  { slug: 'gruzija-kazbegi', title: 'Kazbegi i Svaneti', region: 'Kavkaz', country: 'Gruzija', date: `12${nb}dana · Tbilisi – Mestia`, days: 12,
    agency: 2100, diy: 450, price: 59, sale: null, coord: '42.7°N 44.6°E',
    stats: [['altitude', `5.047${nb}m`, 'Kazbek'], ['distance', `860${nb}km`, 'Kilometraža'], ['days', `12${nb}dana`, 'Trajanje'], ['budget', `450${nb}€`, 'Budžet sam']] },
  { slug: 'kirgistan-pamir', title: 'Son-Kul i Pamir', region: 'Tjen Šan', country: 'Kirgistan', date: `14${nb}dana · 3.016${nb}m jezero`, days: 14,
    agency: 3200, diy: 640, price: 79, sale: null, coord: '41.8°N 75.1°E',
    stats: [['altitude', `3.016${nb}m`, 'Son-Kul'], ['temp', `4${nb}°C`, 'Noću'], ['days', `14${nb}dana`, 'Trajanje'], ['budget', `640${nb}€`, 'Budžet sam']] },
];
const R = trips[0];
const img = (slug, n = 'cover') => `img/${slug}/${n}.jpg`;

// Ikonice: ručno crtane, 24px mreža, potez 1.5, okrugli krajevi.
const P = {
  altitude: '<path d="M2.5 19.5 9 8.5l4 6.5 2.5-3.5 6 8Z"/><path d="m7.3 11.4 1.7 1.2 1.6-1.4"/>',
  temp: '<path d="M10 13.8V5a2 2 0 1 1 4 0v8.8a4 4 0 1 1-4 0Z"/><path d="M12 9.5v7"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="m9.5 4.5 2.5 2 2.5-2M9.5 19.5l2.5-2 2.5 2"/>',
  distance: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8"/>',
  days: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  countries: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.6 3.4 5.5 3.4 8.5s-1 5.9-3.4 8.5c-2.4-2.6-3.4-5.5-3.4-8.5s1-5.9 3.4-8.5Z"/>',
  budget: '<rect x="3.5" y="6.5" width="17" height="13" rx="2.5"/><path d="M3.5 10.5h17M15 15h2.5M6 6.5l9-3 1 3"/>',
  user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
  bag: '<path d="M5 8.5h14l-1 11.5H6Z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  chevR: '<path d="m9.5 6 6 6-6 6"/>',
  chevL: '<path d="m14.5 6-6 6 6 6"/>',
  chevD: '<path d="m6 9.5 6 6 6-6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  play: '<path d="M8 5.5v13l10.5-6.5Z"/>',
  pause: '<path d="M8.5 5.5v13M15.5 5.5v13"/>',
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
  map: '<path d="M9 4.5 3.5 6.5v13l5.5-2 6 2 5.5-2v-13l-5.5 2Z"/><path d="M9 4.5v13M15 6.5v13"/>',
  video: '<rect x="3.5" y="6" width="12" height="12" rx="2"/><path d="m15.5 10.5 5-3v9l-5-3"/>',
  list: '<path d="M9 7h11M9 12h11M9 17h11M4.5 7h.5M4.5 12h.5M4.5 17h.5"/>',
  alert: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.5M12 16.2v.3"/>',
  refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  share: '<path d="M12 3.5v11M8 7.5l4-4 4 4M5.5 11.5v8h13v-8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  gondola: '<path d="M3 5l18-2M12 4v4"/><rect x="6.5" y="8" width="11" height="10" rx="2.5"/><path d="M6.5 12.5h11"/>',
  food: '<path d="M7 3.5v17M4.5 3.5v5a2.5 2.5 0 0 0 5 0v-5M16.5 20.5v-17c-2 1-3 3.5-3 7h3"/>',
  bed: '<path d="M3.5 19V6M3.5 15h17v4M20.5 15v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="11.5" r="1.8"/>',
  ticket: '<path d="M3.5 8a2 2 0 0 0 0 4 2 2 0 0 1 0 4v2.5h17V16a2 2 0 0 1 0-4 2 2 0 0 0 0-4V5.5h-17Z"/><path d="M14 5.5v13" stroke-dasharray="1.5 2"/>',
  bus: '<rect x="5" y="3.5" width="14" height="14" rx="2.5"/><path d="M5 11h14M8 17.5v2.5M16 17.5v2.5M8 14.5h.5M15.5 14.5h.5"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
  wifiOff: '<path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5-2.7M14 10.3A10 10 0 0 1 19 13M2 9.5a15 15 0 0 1 4.5-3M10.5 5.6A15 15 0 0 1 22 9.5"/><circle cx="12" cy="19.5" r=".6"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/>',
};
const ic = (n, s = 20, extra = '') =>
  `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" ${extra}>${P[n]}</svg>`;
const icFill = (n, s = 20) =>
  `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">${P[n]}</svg>`;

// Statusna traka telefona
const statusBar = (c = '#000') => `<div class="sbar" style="color:${c}">
  <span class="sbt">9:41</span>
  <span class="sbi"><svg width="18" height="12" viewBox="0 0 18 12" fill="${c}"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>
  <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"><path d="M1.5 4.3a9.5 9.5 0 0 1 13 0M4 7a6 6 0 0 1 8 0"/><circle cx="8" cy="10" r="1" fill="${c}" stroke="none"/></svg>
  <svg width="27" height="13" viewBox="0 0 27 13" fill="none"><rect x=".5" y=".5" width="23" height="12" rx="3.5" stroke="${c}" opacity=".4"/><rect x="2" y="2" width="18" height="9" rx="2" fill="${c}"/><path d="M25 4.5v4" stroke="${c}" stroke-width="1.5" stroke-linecap="round" opacity=".5"/></svg></span></div>`;

// Okvir telefona: 390×844 ekran, tanak ram, koncentrični radijusi (56 spolja, 47 unutra).
function phone(inner, { s = 0.62, sb = '#000', hi = '#000', bg = '#fff', label = '', note = '', cls = '' } = {}) {
  const W = 408, H = 862;
  return `<figure class="phf ${cls}" style="width:${W * s}px">
  <div class="phw" style="width:${W * s}px;height:${H * s}px">
   <div class="dev" style="transform:scale(${s})">
    <div class="scrn" style="background:${bg}">${inner}${statusBar(sb)}<div class="island"></div><div class="homei" style="background:${hi}"></div></div>
   </div></div>
  ${label ? `<figcaption><b>${label}</b>${note ? `<span>${note}</span>` : ''}</figcaption>` : ''}</figure>`;
}
// Proizvoljan okvir (desktop, email, isečak)
function frame(inner, { w, h, s, label = '', note = '', chrome = '', cls = '', radius = 12 } = {}) {
  return `<figure class="frf ${cls}" style="width:${w * s}px">
  <div class="frw" style="width:${w * s}px;height:${h * s}px;border-radius:${radius}px">
   <div class="frd" style="width:${w}px;height:${h}px;transform:scale(${s})">${inner}</div></div>
  ${label ? `<figcaption><b>${label}</b>${note ? `<span>${note}</span>` : ''}</figcaption>` : ''}</figure>`;
}

// Kontrast (WCAG 2.x)
function lum(hex) {
  const c = hex.replace('#', '').match(/../g).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return ((x + 0.05) / (y + 0.05)).toFixed(1).replace('.', ',');
}

// Topografske linije (deterministički pseudo-šum)
function topo(w, h, { cx = 0.6, cy = 0.45, n = 9, R = 0.75, seed = 1, stroke = '#9A3B1E', op = 0.35, sw = 1 } = {}) {
  let out = '';
  const D = Math.max(w, h);
  for (let k = 1; k <= n; k++) {
    const r0 = (D * R * k) / n;
    let d = '';
    for (let i = 0; i <= 120; i++) {
      const t = (i / 120) * Math.PI * 2;
      const r = r0 * (1 + 0.13 * Math.sin(3 * t + seed + k * 0.25) + 0.07 * Math.sin(5 * t + seed * 2 - k * 0.2) + 0.04 * Math.sin(9 * t + seed * 3));
      const x = w * cx + r * Math.cos(t) * 1.15, y = h * cy + r * Math.sin(t) * 0.8;
      d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    out += `<path d="${d}Z" fill="none" stroke="${stroke}" stroke-opacity="${op}" stroke-width="${sw}"/>`;
  }
  return out;
}

module.exports = { nb, fmt, eur, trips, R, img, ic, icFill, phone, frame, contrast, topo, statusBar };
