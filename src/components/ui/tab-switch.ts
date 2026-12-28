/**
 * Putovanja ↔ Merch: ono sa čega se odlazi spusti se ispod ekrana dok pozadina polako bledi u čistu podlogu,
 * stranica se zameni na praznoj podlozi, pa se novo podigne odozdo. Obične animacije elemenata (bez snimaka ekrana),
 * pa radi isto u svim pregledačima i može da se prekine na pola.
 *
 * `data-tab-item`: deo koji se spušta i podiže. `data-tab-fade`: deo koji bledi (pozadina, futer, crtice, korpa).
 * `data-tab-page`: okvir stranice. Dok nova stranica stiže, `:root[data-tab-wait]` sakriva te delove i skelete.
 */
type Router = { push: (href: string) => void };
type Leaving = { from: string; animations: Animation[]; timer: number; undo: () => void };

const LEAVE_MS = 400;
const RISE_MS = 720;
const FADE_IN_MS = 900;
const LEAVE_EASE = "cubic-bezier(0.5, 0, 0.9, 0.45)";
const RISE_EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

let leaving: Leaving | null = null;
let waiting: { path: string; stop: () => void } | null = null;

const shown = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)].filter((el) => el.getClientRects().length > 0);
/** Gde element stoji kad miruje (bez pomeraja animacije koja možda još traje). */
const restTop = (el: HTMLElement) => el.getBoundingClientRect().top - new DOMMatrix(getComputedStyle(el).transform).m42;
const onScreen = (el: HTMLElement) => restTop(el) < window.innerHeight && restTop(el) + el.offsetHeight > 0;
/** Svi delovi idu isti put, pa se slika kreće kao celina i ništa ne prelazi preko drugog. */
const below = (items: HTMLElement[]) => `translateY(${Math.round(window.innerHeight - Math.min(...items.map(restTop)) + 40)}px)`;

/** Klik na prekidač. `before` se zove na početku (npr. da se zaustavi snimak) i vraća kako se to poništava. */
export function switchTab(router: Router, from: string, to: string, before: () => () => void) {
  if (leaving) {
    // Predomislio se dok stara stranica još odlazi: vrati je istim putem.
    if (to === leaving.from) {
      window.clearTimeout(leaving.timer);
      leaving.animations.forEach((a) => a.reverse());
      leaving.undo();
      leaving = null;
    }
    return;
  }
  if (from === to) return;
  if (!shown("[data-tab-item]").length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    router.push(to);
    return;
  }
  waiting?.stop();
  const undo = before();
  const items = shown("[data-tab-item]").filter(onScreen);
  const away = below(items);
  const animations = [
    ...items.map((el) => el.animate({ transform: away }, { duration: LEAVE_MS, easing: LEAVE_EASE, fill: "forwards" })),
    ...shown("[data-tab-fade]").map((el) => el.animate({ opacity: 0 }, { duration: LEAVE_MS, easing: "ease-in-out", fill: "forwards" })),
  ];
  const timer = window.setTimeout(() => {
    leaving = null;
    waitFor(to);
    router.push(to);
  }, LEAVE_MS);
  leaving = { from, animations, timer, undo };
}

/** Čeka da nova stranica stigne (i kad je veza spora), pa je podigne. */
function waitFor(path: string) {
  const root = document.documentElement;
  root.dataset.tabWait = "";
  const stop = () => {
    observer.disconnect();
    window.clearTimeout(limit);
    delete root.dataset.tabWait;
    waiting = null;
  };
  const check = () => {
    if (window.location.pathname !== path || !shown(`[data-tab-page="${path}"]`).length) return;
    stop();
    rise();
  };
  const observer = new MutationObserver(check);
  observer.observe(document.body, { childList: true, subtree: true });
  // Ako nešto pođe naopako, stranica nikad ne ostaje sakrivena.
  const limit = window.setTimeout(stop, 6000);
  waiting = { path, stop };
}

function rise() {
  const items = shown("[data-tab-item]").filter(onScreen);
  const from = below(items);
  items.forEach((el, i) =>
    el.animate([{ transform: from }, { transform: "none" }], { duration: RISE_MS, delay: Math.min(i, 8) * 40, easing: RISE_EASE, fill: "backwards" }),
  );
  shown("[data-tab-fade]").forEach((el) => el.animate([{ opacity: 0 }, {}], { duration: FADE_IN_MS, easing: "ease-in-out", fill: "backwards" }));
}

/** Zove se posle svake promene putanje: stranica je možda već tu, pre nego što posmatrač išta vidi. */
export function arrive(pathname: string) {
  if (waiting && waiting.path === pathname && shown(`[data-tab-page="${pathname}"]`).length) {
    waiting.stop();
    rise();
  }
}
