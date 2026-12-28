/**
 * Kartica putovanja se otvara u stranicu (i nazad) preko View Transitions API-ja.
 * Pregledač bez podrške ili „smanji pokrete": običan prelaz, bez animacije.
 * Kartica nosi `data-trip-card="slug"`, a vrh stranice putovanja `data-trip-hero="slug"` (uvek imenovan u CSS-u).
 */
type Router = { push: (href: string) => void };
type Pending = { path: string; selector: string; name: boolean; done: () => void };

/** Fotografija i naslov putuju odvojeno, pa se naslov ne duplira dok se slike pretapaju. */
function setNames(card: HTMLElement, on: boolean) {
  card.style.viewTransitionName = on ? "trip-photo" : "";
  const title = card.querySelector<HTMLElement>("[data-trip-title]");
  if (title) title.style.viewTransitionName = on ? "trip-title" : "";
}

/** Poslednji kadar snimka: sledeća stranica nastavlja isti snimak sa istog mesta. */
type Frame = { slug: string; still: HTMLCanvasElement; time: number };
let frame: Frame | null = null;
export const frameFor = (slug: string) => (frame?.slug === slug ? frame : null);

/** Zaustavlja snimak i pamti trenutni kadar. */
function captureFrame(card: HTMLElement, slug: string) {
  const video = card.querySelector("video");
  if (!video || video.readyState < 2 || !video.videoWidth) return null;
  const still = document.createElement("canvas");
  still.width = video.videoWidth;
  still.height = video.videoHeight;
  still.getContext("2d")?.drawImage(video, 0, 0);
  still.className = "absolute inset-0 size-full object-cover";
  frame = { slug, still, time: video.currentTime };
  video.pause();
  return { video, still };
}

/** Snimak zamenjuje slikom trenutnog kadra: pregledači video ne prenose pouzdano u animaciju. */
function freezeVideo(card: HTMLElement, slug: string) {
  const shot = captureFrame(card, slug);
  if (!shot) return;
  shot.video.after(shot.still);
  shot.video.style.display = "none";
}

let pending: Pending | null = null;
let last: string | null = null;

/** Poslednje otvoreno putovanje: početna se vraća na njegovu karticu. */
export const lastTrip = () => last;
export const rememberTrip = (slug: string) => {
  last = slug;
};

const visible = (selector: string) =>
  [...document.querySelectorAll<HTMLElement>(selector)].find((el) => el.getClientRects().length > 0);

function run(router: Router, kind: "open" | "close", next: Omit<Pending, "done">, from?: HTMLElement) {
  const root = document.documentElement;
  if (!document.startViewTransition || !from || pending || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    router.push(next.path);
    return;
  }
  if (last) freezeVideo(from, last);
  if (kind === "open") setNames(from, true);
  root.dataset.morph = kind;
  const transition = document.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        // Ako stranica kasni, ne zamrzavaj ekran.
        const limit = window.setTimeout(() => pending?.done(), 1500);
        pending = {
          ...next,
          done: () => {
            window.clearTimeout(limit);
            pending = null;
            resolve();
          },
        };
        router.push(next.path);
      }),
  );
  transition.ready.catch(() => {});
  transition.finished.finally(() => {
    delete root.dataset.morph;
    document.querySelectorAll<HTMLElement>("[data-trip-card]").forEach((el) => setNames(el, false));
  });
}

export function openTrip(router: Router, slug: string) {
  last = slug;
  run(router, "open", { path: `/trip/${slug}`, selector: `[data-trip-hero="${slug}"]`, name: false }, visible(`[data-trip-card="${slug}"]`));
}

export function closeTrip(router: Router, slug: string) {
  last = slug;
  // Vrh stranice van ekrana (skrolovano nadole): nema šta da se skupi u karticu.
  const hero = visible(`[data-trip-hero="${slug}"]`);
  const onScreen = hero && hero.getBoundingClientRect().bottom > 80;
  run(router, "close", { path: "/", selector: `[data-trip-card="${slug}"]`, name: true }, onScreen ? hero : undefined);
}

/** Pri odlasku na Merch: snimak stane, a povratak je na istu karticu i isti kadar. Vraća „ipak ostajem". */
export function rememberCard(): () => void {
  const cards = visible("[data-tab-cards]");
  if (!cards?.dataset.tabCards) return () => {};
  last = cards.dataset.tabCards;
  const shot = captureFrame(cards, last);
  return () => void shot?.video.play().catch(() => {});
}

/** Zove se kad se promeni putanja: čeka da nova stranica i njena slika budu spremne, pa pušta animaciju. */
export async function settle(pathname: string) {
  const p = pending;
  if (!p || p.path !== pathname) return;
  // Bez requestAnimationFrame: pregledač ne iscrtava dok traje priprema prelaza.
  for (let i = 0; i < 40 && pending === p; i++) {
    const el = visible(p.selector);
    if (el) {
      if (p.name) setNames(el, true);
      const img = el.querySelector("img");
      if (img) await Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 400))]);
      break;
    }
    await new Promise((r) => setTimeout(r, 25));
  }
  if (pending === p) p.done();
}
