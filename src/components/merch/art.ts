/**
 * Pojednostavljeni crteži primer proizvoda (viewBox 400×500), u bojama iz loga emisije. Jedan izvor za sve:
 * na stranici su živi SVG (klase `a-*` pokreće globals.css), a `scripts/generate-merch-placeholders.mjs`
 * od istih crteža pravi slike za korpu, porudžbinu, mejlove i deljenje. Prave fotografije proizvoda ih zamenjuju.
 */
import type { MerchProduct } from "@/types";

const NAVY = "#231a3d";
const ORANGE = "#ee8f1f";
const GREEN = "#12764a";
const RED = "#cf2350";
const CREAM = "#f8f0df";
const STONE = "#9aa3a6";

type Cloth = { base: string; dark: string; light: string; line: string };
const CLOTH: Record<string, Cloth> = {
  crna: { base: "#2a2730", dark: "#1b1920", light: "#3a3643", line: "#57525f" },
  bela: { base: "#f7f3ea", dark: "#dcd5c6", light: "#ffffff", line: "#b9b09e" },
  maslinasta: { base: "#66704d", dark: "#4d5639", light: "#7b8660", line: "#96a07b" },
  pescana: { base: "#d6bf9b", dark: "#b99f78", light: "#e6d4b6", line: "#9c835d" },
  bez: { base: "#e4d3b2", dark: "#c5b08a", light: "#f1e5cc", line: "#a48e68" },
};

/** Podloga kartice: jedna puna boja po proizvodu. */
export const ART_GROUND: Record<string, string> = {
  "majica-planine": ORANGE,
  "duks-greben": "#a9cdd6",
  "kacket-kompas": RED,
  "solja-logor": GREEN,
  "poster-mapa-ruta": "#3a2e66",
  "marama-vetar": "#ecd09b",
};

/** Boja slova preko podloge: tamna na svetlim, svetla na tamnim. */
export const ART_INK: Record<string, string> = {
  "majica-planine": NAVY,
  "duks-greben": NAVY,
  "kacket-kompas": "#fff",
  "solja-logor": "#fff",
  "poster-mapa-ruta": "#fff",
  "marama-vetar": NAVY,
};

const spruce = (x: number, y: number, s: number, fill: string) =>
  `<path transform="translate(${x} ${y}) scale(${s})" fill="${fill}" d="M0 -100 L22 -62 H11 L32 -30 H16 L40 4 H7 V20 H-7 V4 H-40 L-16 -30 H-32 L-11 -62 H-22 Z"/>`;

/** Štampa na majici: planine, sunce i put, u krugu. */
const badge = (id: string) => `
  <clipPath id="${id}"><circle cx="200" cy="236" r="52"/></clipPath>
  <circle cx="200" cy="236" r="56" fill="${CREAM}"/>
  <g clip-path="url(#${id})">
    <rect x="140" y="180" width="120" height="120" fill="#a9cdd6"/>
    <circle class="a-sun" cx="220" cy="214" r="15" fill="${ORANGE}"/>
    <path d="M140 250 L170 204 L188 228 L206 198 L240 246 L262 228 V300 H140 Z" fill="${STONE}"/>
    <path d="M170 204 L179 216 L172 222 L166 214 L161 218 Z M206 198 L217 213 L209 220 L202 211 L197 214 Z" fill="${CREAM}"/>
    <path d="M140 262 Q172 236 204 254 T262 246 V300 H140 Z" fill="${GREEN}"/>
    <path d="M196 292 C176 276 232 272 214 262 C204 256 214 252 222 250 L226 251 C220 255 214 257 222 262 C246 274 200 278 226 292 Z" fill="${CREAM}"/>
    ${spruce(164, 274, 0.24, NAVY)}${spruce(178, 282, 0.18, NAVY)}${spruce(244, 270, 0.22, NAVY)}
  </g>`;

function tee(c: Cloth) {
  return `
  <circle cx="200" cy="262" r="196" fill="#f7ab4a"/>
  <ellipse cx="200" cy="446" rx="104" ry="9" fill="${NAVY}" opacity=".22"/>
  <g class="a-swing">
    <path d="M151 106 Q200 146 249 106 L262 116 Q200 172 138 116 Z" fill="${c.dark}"/>
    <path d="M146 110 C166 152 234 152 254 110 L290 124 C318 135 334 160 346 200 L356 238 Q358 246 350 249 L312 262 Q304 264 301 257 L292 236 L295 404 Q295 412 286 413 Q200 422 114 413 Q105 412 105 404 L108 236 L99 257 Q96 264 88 262 L50 249 Q42 246 44 238 L54 200 C66 160 82 135 110 124 Z" fill="${c.base}"/>
    <path d="M292 236 L286 196 Q276 300 284 350 Q288 392 268 415 L286 413 Q295 412 295 404 Z" fill="${c.dark}"/>
    <path d="M108 236 L114 196 Q124 268 116 322 Q112 350 107 330 Z" fill="${c.dark}"/>
    <path d="M110 124 C92 131 78 146 68 168 Q92 142 128 134 Z" fill="${c.light}"/>
    <path d="M140 398 Q168 372 160 330 Q180 380 158 416 Z M244 344 Q250 384 226 418 L240 417 Q262 388 244 344 Z" fill="${c.dark}" opacity=".7"/>
    <path d="M146 110 C166 152 234 152 254 110" fill="none" stroke="${c.light}" stroke-width="8"/>
    <path d="M139 120 C164 166 236 166 261 120" fill="none" stroke="${c.line}" stroke-width="1.6" stroke-dasharray="5 4"/>
    <path d="M107 400 Q200 410 293 400 M48 236 L96 253 M352 236 L304 253" fill="none" stroke="${c.line}" stroke-width="1.6" stroke-dasharray="5 4"/>
    ${badge("merch-badge")}
  </g>`;
}

function hoodie(c: Cloth) {
  const thread = c === CLOTH.crna ? CREAM : NAVY;
  return `
  <path d="M-1200 420 H-200 Q60 300 200 372 T600 350 H1600 V900 H-1200 Z" fill="#7fb0ae"/>
  ${spruce(44, 396, 1.15, GREEN)}${spruce(366, 392, 1.5, GREEN)}${spruce(322, 412, 0.8, "#0c5a38")}
  <ellipse cx="200" cy="448" rx="112" ry="9" fill="${NAVY}" opacity=".22"/>
  <g class="a-breathe">
    <path d="M134 146 C108 154 90 170 82 200 L48 378 Q46 392 60 395 L90 400 Q103 402 105 389 L118 316 V416 Q118 428 131 428 H269 Q282 428 282 416 V316 L295 389 Q297 402 310 400 L340 395 Q354 392 352 378 L318 200 C310 170 292 154 266 146 Z" fill="${c.base}"/>
    <path d="M118 316 L122 206 Q132 290 126 330 Q122 356 118 350 Z M282 316 L278 206 Q262 300 272 380 Q276 408 262 428 H269 Q282 428 282 416 Z" fill="${c.dark}"/>
    <path d="M54 350 L49 378 Q46 392 60 395 L90 400 Q103 402 105 389 L110 361 Z M346 350 L351 378 Q354 392 340 395 L310 400 Q297 402 295 389 L290 361 Z M118 406 V416 Q118 428 131 428 H269 Q282 428 282 416 V406 Z" fill="${c.dark}"/>
    <path d="M64 356 L58 392 M78 359 L72 396 M92 361 L87 398 M336 356 L342 392 M322 359 L328 396 M308 361 L313 398 M140 408 V427 M160 408 V427 M180 408 V427 M200 408 V427 M220 408 V427 M240 408 V427 M260 408 V427" stroke="${c.line}" stroke-width="1.8" opacity=".7"/>
    <path d="M154 318 H246 L268 372 V386 Q268 392 262 392 H138 Q132 392 132 386 V372 Z" fill="${c.light}"/>
    <path d="M154 318 L132 372 M246 318 L268 372" stroke="${c.dark}" stroke-width="5" stroke-linecap="round"/>
    <path d="M128 158 C112 96 146 54 200 54 C254 54 288 96 272 158 C252 196 148 196 128 158 Z" fill="${c.base}"/>
    <path d="M272 158 C288 96 254 54 200 54 C246 66 262 110 246 162 Q240 178 224 184 Q260 180 272 158 Z" fill="${c.dark}"/>
    <path d="M154 152 C144 106 168 80 200 80 C232 80 256 106 246 152 C232 178 168 178 154 152 Z" fill="${c.dark}"/>
    <path d="M166 150 C158 114 176 94 200 94 C224 94 242 114 234 150 C222 168 178 168 166 150 Z" fill="${NAVY}" opacity=".55"/>
    <g class="a-string"><path d="M178 172 Q172 204 177 232" fill="none" stroke="${thread}" stroke-width="4.5" stroke-linecap="round"/><path d="M177 228 V242" stroke="${ORANGE}" stroke-width="7" stroke-linecap="round"/></g>
    <g class="a-string a-late"><path d="M222 172 Q229 200 223 222" fill="none" stroke="${thread}" stroke-width="4.5" stroke-linecap="round"/><path d="M223 218 V232" stroke="${ORANGE}" stroke-width="7" stroke-linecap="round"/></g>
    <circle cx="238" cy="258" r="8" fill="${ORANGE}"/>
    <path class="a-draw" pathLength="1" d="M136 296 L158 276 L170 286 L196 252 L212 274 L226 264 L264 296" fill="none" stroke="${thread}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/>
  </g>`;
}

function cap(c: Cloth) {
  const ticks = Array.from({ length: 24 }, (_, i) => `<path d="M200 ${i % 6 ? 74 : 62} V88" transform="rotate(${i * 15} 200 250)" stroke="#fff" stroke-width="${i % 6 ? 3 : 6}" stroke-linecap="round" opacity=".5"/>`).join("");
  return `
  <circle cx="200" cy="250" r="190" fill="#dd4468"/><circle cx="200" cy="250" r="150" fill="${RED}"/>${ticks}
  <ellipse cx="200" cy="372" rx="118" ry="10" fill="${NAVY}" opacity=".25"/>
  <g class="a-tip">
    <path d="M78 292 C74 186 128 134 200 134 C272 134 326 186 322 292 Q200 262 78 292 Z" fill="${c.base}"/>
    <path d="M322 292 C326 186 272 134 200 134 C262 152 290 206 286 278 Z" fill="${c.dark}"/>
    <path d="M94 238 C104 180 142 150 188 142 C150 164 128 196 120 244 Z" fill="${c.light}"/>
    <path d="M200 134 C158 160 138 214 138 277 M200 134 C242 160 262 214 262 277" fill="none" stroke="${c.line}" stroke-width="1.8" stroke-dasharray="5 4"/>
    <rect x="187" y="126" width="26" height="13" rx="6.5" fill="${ORANGE}"/>
    <circle cx="112" cy="222" r="3.5" fill="${c.dark}"/><circle cx="288" cy="222" r="3.5" fill="${c.line}"/>
    <path d="M78 286 Q200 254 322 286 C352 302 364 330 352 346 Q346 354 332 348 Q200 306 68 348 Q54 354 48 346 C36 330 48 302 78 286 Z" fill="${c.light}"/>
    <path d="M48 346 C44 340 42 334 43 326 Q200 270 357 326 C358 334 356 340 352 346 Q346 354 332 348 Q200 306 68 348 Q54 354 48 346 Z" fill="${c.dark}"/>
    <path d="M62 316 Q200 266 338 316 M70 303 Q200 260 330 303" fill="none" stroke="${c.line}" stroke-width="1.6" stroke-dasharray="5 4"/>
    <circle cx="200" cy="212" r="42" fill="${ORANGE}"/><circle cx="200" cy="212" r="35" fill="${CREAM}"/>
    <path d="M200 182 V188 M200 236 V242 M170 212 H176 M224 212 H230" stroke="${NAVY}" stroke-width="4" stroke-linecap="round"/>
    <g class="a-needle"><path d="M200 186 L209 212 H191 Z" fill="${RED}"/><path d="M200 238 L191 212 H209 Z" fill="${NAVY}"/><circle cx="200" cy="212" r="4" fill="${CREAM}"/></g>
  </g>`;
}

function mug() {
  const c = CLOTH.bela;
  return `
  <path d="M-1200 380 H-200 Q80 356 260 386 T600 370 H1600 V900 H-1200 Z" fill="#0c5a38"/>
  ${spruce(26, 390, 1.3, "#0f6640")}${spruce(384, 384, 1.7, "#0f6640")}
  <g fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".85">
    <path class="a-steam" d="M168 176 C150 152 186 138 168 112 C156 94 172 84 168 72"/>
    <path class="a-steam a-late" d="M202 170 C184 146 220 130 202 102 C190 84 206 70 202 56"/>
    <path class="a-steam a-later" d="M236 176 C218 152 254 138 236 112 C224 94 240 84 236 72"/>
  </g>
  <ellipse cx="206" cy="420" rx="112" ry="10" fill="#06301e" opacity=".5"/>
  <path d="M284 242 C346 232 352 354 276 356" fill="none" stroke="${NAVY}" stroke-width="25" stroke-linecap="round"/>
  <path d="M282 242 C340 236 344 346 276 350" fill="none" stroke="${c.base}" stroke-width="15" stroke-linecap="round"/>
  <path d="M108 208 L116 396 Q117 414 136 414 H264 Q283 414 284 396 L292 208 Z" fill="${c.base}"/>
  <path d="M292 208 L284 396 Q283 414 264 414 H232 Q256 408 257 384 L262 214 Z" fill="${c.dark}"/>
  <path d="M116 396 Q117 414 136 414 H264 Q283 414 284 396 L284 400 Q200 412 116 400 Z" fill="${NAVY}"/>
  <ellipse cx="200" cy="208" rx="92" ry="19" fill="${NAVY}"/><ellipse cx="200" cy="208" rx="83" ry="13.5" fill="${c.dark}"/><ellipse cx="200" cy="212" rx="75" ry="9" fill="#6b3f22"/>
  <path d="M136 210 Q150 204 176 204" fill="none" stroke="#9b6540" stroke-width="3" stroke-linecap="round"/>
  <path d="M124 246 L128 344" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
  <g fill="${NAVY}"><circle cx="144" cy="250" r="1.6"/><circle cx="238" cy="244" r="2"/><circle cx="156" cy="388" r="2"/><circle cx="226" cy="384" r="1.5"/><circle cx="248" cy="318" r="1.6"/><circle cx="138" cy="300" r="1.4"/></g>
  <path d="M146 352 L180 288 L214 352 Z" fill="${ORANGE}"/><path d="M180 288 L214 352 H196 Z" fill="#c96f10"/><path d="M180 316 L191 352 H169 Z" fill="${NAVY}"/>
  <path d="M176 280 L180 288 L184 280" fill="none" stroke="${NAVY}" stroke-width="3" stroke-linecap="round"/>
  <g class="a-flame"><path d="M232 354 C214 344 222 326 230 312 C234 322 240 320 240 310 C254 326 254 346 238 354 Z" fill="${RED}"/><path d="M234 354 C225 346 230 336 235 328 C244 338 244 348 238 354 Z" fill="#ffc64d"/></g>
  <path d="M218 358 L252 351 M218 351 L252 358" stroke="#7a4a26" stroke-width="5" stroke-linecap="round"/>
  <path d="M140 362 H262" stroke="${GREEN}" stroke-width="4" stroke-linecap="round"/>`;
}

function poster() {
  const stars = [[40, 70], [352, 58], [372, 190], [24, 236], [364, 388], [46, 420], [330, 460], [86, 34]] as const;
  const pin = (x: number, y: number, k: number) =>
    `<g transform="translate(${x} ${y})"><g class="a-pin" style="--k:${k}"><path d="M0 0 C-6 -10 -11 -15 -11 -22 A11 11 0 0 1 11 -22 C11 -15 6 -10 0 0 Z" fill="${RED}"/><circle cy="-22" r="4.2" fill="${CREAM}"/></g></g>`;
  return `
  ${stars.map(([x, y], i) => `<g transform="translate(${x} ${y})"><path class="a-star" style="--k:${i}" d="M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2 Z" fill="#ffd98a"/></g>`).join("")}
  <g class="a-swing">
    <path d="M96 92 L200 42 L304 92" fill="none" stroke="${CREAM}" stroke-width="3"/><circle cx="200" cy="42" r="6" fill="${ORANGE}"/>
    <rect x="96" y="96" width="208" height="318" fill="${CREAM}"/>
    <clipPath id="merch-map"><rect x="108" y="112" width="184" height="246"/></clipPath>
    <g clip-path="url(#merch-map)">
      <rect x="108" y="112" width="184" height="246" fill="#cfe0c2"/>
      <path d="M96 210 C130 180 170 196 176 232 C182 268 142 296 96 286 Z" fill="#b5d0a8"/><path d="M96 226 C122 206 148 214 152 236 C156 258 130 274 96 270 Z" fill="#9cc090"/>
      <path d="M210 100 C196 140 226 172 262 166 C292 160 306 140 304 100 Z" fill="#b5d0a8"/><path d="M230 100 C222 128 240 148 264 144 C284 140 292 124 290 100 Z" fill="#9cc090"/>
      <path d="M206 370 C200 316 240 286 304 300 V370 Z" fill="#b5d0a8"/><path d="M228 370 C226 332 256 312 304 322 V370 Z" fill="#9cc090"/>
      <path d="M96 316 C130 300 150 322 168 334 C190 348 180 370 168 376 H96 Z" fill="#a9cdd6"/>
      <path d="M176 100 C168 140 200 168 210 206 C220 246 190 270 176 300 C168 318 180 330 168 340" fill="none" stroke="#a9cdd6" stroke-width="6"/>
      <path d="M128 176 L144 148 L153 162 L162 146 L180 176 Z" fill="${STONE}"/><path d="M144 148 L149 156 L143 160 L139 157 Z M162 146 L168 155 L162 158 L157 155 Z" fill="#fff"/>
      <path d="M232 232 L250 200 L261 217 L270 206 L286 232 Z" fill="${STONE}"/><path d="M250 200 L256 209 L250 214 L245 209 Z" fill="#fff"/>
      ${spruce(122, 250, 0.2, GREEN)}${spruce(136, 258, 0.24, GREEN)}${spruce(262, 348, 0.24, GREEN)}${spruce(278, 342, 0.2, GREEN)}${spruce(256, 130, 0.2, GREEN)}
      <path d="M132 338 C176 316 128 286 168 262 C206 240 176 196 212 188 C244 180 232 152 264 142" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
      <path class="a-draw a-slow" pathLength="1" d="M132 338 C176 316 128 286 168 262 C206 240 176 196 212 188 C244 180 232 152 264 142" fill="none" stroke="${ORANGE}" stroke-width="5" stroke-linecap="round"/>
    </g>
    ${pin(132, 338, 0)}${pin(168, 262, 1)}${pin(212, 188, 2)}${pin(264, 142, 3)}
    <path d="M112 376 H214 M112 388 H180" stroke="${NAVY}" stroke-width="6" stroke-linecap="round"/><circle cx="278" cy="381" r="11" fill="${ORANGE}"/><path d="M278 373 L282 381 L278 389 L274 381 Z" fill="${CREAM}"/>
    <path d="M304 96 V414 H286 Q300 250 286 96 Z" fill="${NAVY}" opacity=".08"/>
    <rect x="86" y="86" width="228" height="15" rx="7.5" fill="#a86a35"/><rect x="86" y="408" width="228" height="15" rx="7.5" fill="#a86a35"/><path d="M96 91 H300 M96 413 H300" stroke="#c98a50" stroke-width="3" stroke-linecap="round"/>
  </g>`;
}

function buff(c: Cloth) {
  const wave = (y: number, stroke: string, w: number) => `<path d="M70 ${y} Q105 ${y - 22} 140 ${y} T210 ${y} T280 ${y} T350 ${y}" fill="none" stroke="${stroke}" stroke-width="${w}"/>`;
  return `
  <circle cx="200" cy="250" r="180" fill="#f5e0b8"/>
  <g fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round">
    <path class="a-wind" pathLength="1" d="M-60 128 H92 C130 128 128 82 98 86 C80 90 84 110 98 108"/>
    <path class="a-wind a-late" pathLength="1" d="M250 414 H430 C468 414 466 368 436 372"/>
    <path class="a-wind a-later" pathLength="1" d="M270 96 H400 C430 96 430 62 406 64"/>
  </g>
  <ellipse cx="200" cy="432" rx="100" ry="9" fill="${NAVY}" opacity=".18"/>
  <g class="a-flutter">
    <clipPath id="merch-buff"><path d="M104 152 C96 220 84 300 92 352 C104 392 150 372 176 392 C204 414 226 384 258 392 C296 400 318 372 308 330 C298 280 304 210 296 152 C270 184 130 184 104 152 Z"/></clipPath>
    <g clip-path="url(#merch-buff)">
      <rect x="70" y="120" width="260" height="300" fill="${c.base}"/>
      ${wave(212, c.light, 10)}${wave(240, CREAM, 5)}${wave(262, c.dark, 12)}
      <path d="M70 346 L104 296 L122 318 L152 278 L184 322 L206 300 L240 340 L272 290 L300 326 L330 300 V430 H70 Z" fill="${c.dark}"/>
      <path d="M152 278 L162 292 L153 299 L145 288 Z M272 290 L281 302 L272 308 L265 299 Z M104 296 L112 306 L104 311 L98 304 Z" fill="${CREAM}"/>
      ${wave(368, ORANGE, 5)}
      <path d="M258 150 Q276 270 250 400 L320 400 V150 Z" fill="${NAVY}" opacity=".2"/><path d="M150 176 Q138 280 156 390 Q168 290 162 178 Z" fill="${NAVY}" opacity=".14"/><path d="M116 170 Q106 260 110 340" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".16"/>
    </g>
    <ellipse cx="200" cy="154" rx="96" ry="25" fill="${c.dark}"/><path d="M116 156 Q200 188 284 156 Q200 172 116 156 Z" fill="${NAVY}" opacity=".35"/>
    <path d="M107 160 Q200 196 293 160" fill="none" stroke="${c.line}" stroke-width="1.8" stroke-dasharray="5 4"/>
  </g>`;
}

/** Crtež proizvoda bez podloge (podloga je `ART_GROUND`); `null` ako za proizvod nema crteža. */
export function productArt(slug: string, color: string | null): string | null {
  const c = CLOTH[color ?? "crna"] ?? CLOTH.crna;
  switch (slug) {
    case "majica-planine":
      return tee(c);
    case "duks-greben":
      return hoodie(c);
    case "kacket-kompas":
      return cap(c);
    case "solja-logor":
      return mug();
    case "poster-mapa-ruta":
      return poster();
    case "marama-vetar":
      return buff(c);
    default:
      return null;
  }
}

/**
 * Kombi iz emisije (zelenkasto-sivi VW T3 Syncro, podizni krov, terenske gume) na makadamu: traka na dnu Merch stranice
 * (viewBox 800×260). Predeo klizi, a točkovi prelaze preko kamena: kamen je na 200 ispred prednjeg točka (x 452),
 * put se ponavlja na 400, pa prednji točak naiđe na njega na 50%, a zadnji (x 336) na 79% kruga (`art-front`, `art-rear`).
 */
export function vanArt(): string {
  const trees = (x: number) => `<g transform="translate(${x} 0)">${spruce(40, 196, 0.62, GREEN)}${spruce(84, 200, 0.86, GREEN)}${spruce(236, 197, 0.7, GREEN)}${spruce(420, 200, 0.95, GREEN)}${spruce(462, 198, 0.6, GREEN)}${spruce(610, 199, 0.78, GREEN)}${spruce(742, 197, 0.66, GREEN)}</g>`;
  const peaks = (x: number) => `<g transform="translate(${x} 0)"><path d="M0 200 L90 104 L132 146 L196 74 L268 150 L330 112 L420 190 L520 96 L574 148 L640 88 L720 164 L800 200 Z" fill="#7da9b9"/><path d="M196 74 L220 99 L203 112 L192 97 L178 106 L172 101 Z M520 96 L540 115 L523 126 L510 113 L499 121 Z M640 88 L662 109 L646 122 L634 106 L618 118 L613 114 Z M90 104 L106 120 L92 130 L82 119 L74 121 Z" fill="${CREAM}"/></g>`;
  const track = (x: number) => `<g transform="translate(${x} 0)">
    <path d="M230 241 Q234 231 246 230 Q262 228 270 241 Z" fill="#8d8a94"/><path d="M236 237 Q240 232 250 232 L256 235 Z" fill="#b3b0b8"/>
    <path d="M20 252 h26 M96 247 h12 M150 255 h34 M300 249 h18 M344 256 h22" stroke="#8a5f34" stroke-width="4" stroke-linecap="round"/>
    <path d="M60 246 q5 -6 11 0 Z M190 248 q4 -5 9 0 Z M330 246 q6 -7 13 0 Z M384 253 q4 -5 9 0 Z" fill="${CREAM}" opacity=".8"/>
    <path d="M118 226 l-4 -9 M120 226 l1 -12 M122 226 l5 -8 M356 226 l-4 -8 M358 226 l2 -11 M360 226 l5 -7" stroke="#0c5a38" stroke-width="2.6" stroke-linecap="round"/>
  </g>`;
  const holes = Array.from({ length: 8 }, (_, i) => `<circle cx="0" cy="-7.4" r="1.7" transform="rotate(${i * 45})" fill="#17151c"/>`).join("");
  const wheel = (x: number, at: string) => `<g transform="translate(${x} 219)"><g class="${at}"><g class="a-wheel">
    <circle r="20.5" fill="none" stroke="#1d1a24" stroke-width="4" stroke-dasharray="5 3.05"/><circle r="19.5" fill="#1d1a24"/><circle r="15.5" fill="none" stroke="#38343f" stroke-width="1.6"/>
    <circle r="11.5" fill="#3a3842"/><circle r="11.5" fill="none" stroke="#56535f" stroke-width="1.4"/>${holes}<circle r="3.6" fill="#65626e"/>
  </g></g></g>`;
  const glass = "#24303c";
  return `
  <circle cx="612" cy="98" r="30" fill="${ORANGE}"/>
  <g class="a-far">${peaks(-800)}${peaks(0)}${peaks(800)}</g>
  <path d="M-800 196 H1600 V260 H-800 Z" fill="${GREEN}"/>
  <g class="a-near">${trees(-800)}${trees(0)}${trees(800)}</g>
  <path d="M-800 212 H1600 V260 H-800 Z" fill="#0c5a38"/>
  <path d="M-800 225 H1600 V260 H-800 Z" fill="#b98550"/><path d="M-800 225 H1600 V230 H-800 Z" fill="#d3a56e"/>
  <g class="a-track">${[-800, -400, 0, 400, 800, 1200].map(track).join("")}</g>
  <ellipse cx="394" cy="241" rx="118" ry="5" fill="${NAVY}" opacity=".35"/>
  <g fill="#ecd3ab"><circle class="a-dust" cx="300" cy="232" r="8"/><circle class="a-dust a-puff2" cx="296" cy="230" r="10"/><circle class="a-dust a-puff3" cx="302" cy="234" r="7"/></g>
  <g class="a-body">
    <path d="M298 204 H488 V221 H298 Z" fill="#141219"/>
    <path d="M294 129 L297 113 Q298 110 303 110 H398 L402 129 Z" fill="#aebfbc"/><path d="M296 120 H400 L402 129 H294 Z" fill="#8ba09d"/><path d="M347 111 V128" stroke="#8ba09d" stroke-width="2"/>
    <path d="M405 129 L403 113 H425 Q431 113 436 117 L452 129 Z" fill="#aebfbc"/><path d="M404 121 H441 L452 129 H405 Z" fill="#8ba09d"/>
    <path d="M284 208 L281 172 L291 134 Q292 129 298 129 H448 L480 165 Q493 168 495 180 L497 206 Q497 212 490 212 H290 Q284 212 284 208 Z" fill="#9db2af"/>
    <path d="M281 172 H493 Q495 176 495 180 L497 206 Q497 212 490 212 H290 Q284 212 284 208 Z" fill="#8ba19e"/>
    <path d="M283.5 197 H496.5 L497 206 Q497 212 490 212 H290 Q284 212 284 208 Z" fill="#2b2930"/><path d="M284 197 H496" stroke="#1b1920" stroke-width="1.6"/>
    <path d="M282 172 H492" stroke="#c4d2cf" stroke-width="1.8"/><path d="M294 129.5 H451" stroke="#5d706d" stroke-width="2.2"/>
    <path d="M294 137 H299.5 L296.5 163 H288 Z" fill="#141219"/><path d="M292.5 142 H299 M291.5 147 H298.5 M290.5 152 H298 M289.5 157 H297.5" stroke="#5d706d" stroke-width="1.3"/>
    <path d="M308 136 H338 Q343 136 343 141 V160 Q343 165 338 165 H306 Q302 165 302.5 160 L304 141 Q304.5 136 308 136 Z" fill="${glass}"/>
    <rect x="350" y="136" width="42" height="29" rx="4" fill="${glass}"/>
    <path d="M400 140 Q400 136 404 136 H439 Q442 136 444 138 L466 162 Q467 165 464 165 H404 Q400 165 400 161 Z" fill="${glass}"/>
    <path d="M451 133 L479 165 H473 L447 135 Z" fill="#cfe3e8"/>
    <path d="M310 165 V146 H327 V165 Z" fill="#c98a50"/><path d="M318.5 146 V165" stroke="${CREAM}" stroke-width="4"/><path d="M328 165 V152 H341 V165 Z" fill="${RED}"/><path d="M334.5 152 V165" stroke="${CREAM}" stroke-width="3"/>
    <g class="a-nod"><path d="M356 165 Q356 151 366 148 Q376 146 379 152 L388 155 Q390 159 385 161 L377 162 L378 165 Z" fill="#e3c08e"/><path class="a-ear" d="M363 149 Q356 152 358 162 Q364 163 368 153 Z" fill="#b98f5c"/><circle cx="377" cy="153" r="1.4" fill="${NAVY}"/><circle cx="388" cy="156" r="1.9" fill="${NAVY}"/></g>
    <g class="a-nod a-late"><path d="M408 165 Q410 158 420 158 Q432 158 434 165 Z" fill="${RED}"/><circle cx="423" cy="149" r="8.5" fill="#e2b08a"/><path d="M417 151 Q417 162 426 163 Q433 162 432 151 Q428 155 423 151 Z" fill="#4a2a1c"/><path d="M428 147 h2.4" stroke="${NAVY}" stroke-width="1.8" stroke-linecap="round"/><path d="M431 149 L434.5 151.5 L431 152.5 Z" fill="#e2b08a"/></g>
    <path d="M307 165 L323 136 H330 L314 165 Z M355 165 L371 136 H378 L362 165 Z M404 160 L417 136 H424 L408 165 H404 Z" fill="#fff" opacity=".13"/>
    <rect x="350" y="136" width="42" height="29" rx="4" fill="none" stroke="#dfe8e6" stroke-width="1.8"/>
    <path d="M438 136 V165" stroke="#141219" stroke-width="2.4"/>
    <path d="M346.5 132 V197 M396 132 V197" stroke="#5d706d" stroke-width="1.5"/><path d="M302 172 H345" stroke="#141219" stroke-width="2.6"/>
    <rect x="289" y="176" width="9" height="11" rx="1.5" fill="#141219"/><rect x="291.5" y="178.5" width="4" height="6" rx="1" fill="#3b3842"/>
    <path d="M383 179 H391 M402 179 H410" stroke="#141219" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M283 187 H289 V196 H283.5 Z" fill="#b8321f"/>
    <path d="M487 173 Q493 174 495 181 L496 190 H486 Z" fill="#141219"/><ellipse class="a-lamp" cx="493.5" cy="182" rx="3" ry="6" fill="#ffe3a1"/>
    <rect x="484" y="191" width="10" height="6" rx="1.5" fill="${ORANGE}"/>
    <rect x="273" y="198" width="24" height="10" rx="3" fill="#141219"/><rect x="480" y="199" width="28" height="11" rx="3" fill="#141219"/>
    <path d="M462 160 L468 164" stroke="#141219" stroke-width="3"/><rect x="465" y="154" width="8" height="13" rx="2.5" fill="#141219"/>
    <path d="M308 213 Q309 190 336 190 Q363 190 364 213 Z M424 213 Q425 190 452 190 Q479 190 480 213 Z" fill="#141219"/>
    <path d="M308 197 Q314 189.5 336 189.5 Q358 189.5 364 197 M424 197 Q430 189.5 452 189.5 Q474 189.5 480 197" fill="none" stroke="#6f8683" stroke-width="1.6"/>
  </g>
  ${wheel(336, "a-rear")}${wheel(452, "a-front")}`;
}

/** Crtež važi samo dok proizvod ima primer sliku; čim partner ubaci fotografiju, prikazuje se ona. */
export function hasArt(product: MerchProduct, url: string | null | undefined): boolean {
  return product.isExample && product.slug in ART_GROUND && Boolean(url?.startsWith("/images/merch/crtezi/"));
}
