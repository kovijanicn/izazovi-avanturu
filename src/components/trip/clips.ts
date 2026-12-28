/**
 * Snimci putovanja žive van stranica: jedan `<video>` po fajlu, koji se premešta tamo gde je potreban
 * (kartica na početnoj, vrh stranice putovanja). Zato se nikad ne učitava ponovo i nikad ne kreće ispočetka.
 * Poslednji viđen kadar se pamti kao slika: pokriva snimak dok ne nastavi, pa nema skoka ni treptaja.
 */
const videos = new Map<string, HTMLVideoElement>();
const stills = new Map<string, HTMLCanvasElement>();

export function clipVideo(src: string) {
  let el = videos.get(src);
  if (!el) {
    el = document.createElement("video");
    el.muted = true;
    el.loop = true;
    el.playsInline = true;
    el.preload = "auto";
    el.tabIndex = -1;
    el.setAttribute("aria-hidden", "true");
    el.className = "absolute inset-0 size-full object-cover";
    el.src = src;
    videos.set(src, el);
  }
  el.style.display = "";
  return el;
}

/** Poslednji viđen kadar putovanja; nema ga dok se snimak bar jednom ne pusti. */
export const stillFor = (slug: string) => stills.get(slug);

/** Zaustavlja snimak i pamti kadar na kom je stao. */
export function holdClip(slug: string, video: HTMLVideoElement) {
  video.pause();
  if (video.readyState < 2 || !video.videoWidth || !video.played.length) return;
  const still = document.createElement("canvas");
  still.width = video.videoWidth;
  still.height = video.videoHeight;
  still.getContext("2d")?.drawImage(video, 0, 0);
  stills.set(slug, still);
}
