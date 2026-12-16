// Formatiranje za srpski (latinica). Intl za sr-Latn daje nominativ meseca („4. decembar"),
// a u datumu je ispravan genitiv („4. decembra 2026.").

const MONTHS_GEN = [
  "januara",
  "februara",
  "marta",
  "aprila",
  "maja",
  "juna",
  "jula",
  "avgusta",
  "septembra",
  "oktobra",
  "novembra",
  "decembra",
] as const;

const NBSP = " ";

function toDate(value: string | Date): Date {
  return typeof value === "string" ? new Date(value) : value;
}

/** „4. decembra 2026." (vremenska zona Beograd, da se datum ne pomeri na serveru u UTC-u). */
export function formatDateLong(value: string | Date, withYear = true): string {
  const d = toDate(value);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Belgrade",
    day: "numeric",
    month: "numeric",
    year: "numeric",
  }).formatToParts(d);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const day = get("day");
  const month = get("month");
  const year = get("year");
  const base = `${day}.${NBSP}${MONTHS_GEN[month - 1]}`;
  return withYear ? `${base} ${year}.` : base;
}

/** Trajanje videa: „8 min" (zaokruženo, najmanje 1). */
export function formatMinutes(seconds: number): string {
  return `${Math.max(1, Math.round(seconds / 60))}${NBSP}min`;
}

/** Trajanje puta iz minuta: „50 min", „2 h", „2 h 15 min". */
export function formatDuration(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}${NBSP}min`;
  return m === 0 ? `${h}${NBSP}h` : `${h}${NBSP}h ${m}${NBSP}min`;
}

/** Vreme u videu: „01:12" ili „1:02:05". */
export function formatTimecode(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

/** Kilometri: „1.240 km". */
export function formatKm(km: number): string {
  return `${new Intl.NumberFormat("sr-RS", { maximumFractionDigits: 0 }).format(km)}${NBSP}km`;
}

/**
 * Srpski oblik imenice uz broj: 1 dan, 2 dana, 5 dana; 1 tačka, 2 tačke, 5 tačaka.
 * `forms` = [jednina, paukal (2–4), množina].
 */
export function plural(n: number, forms: readonly [string, string, string]): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}

/** „16 tačaka" sa nepreklopivim razmakom. */
export function countLabel(n: number, forms: readonly [string, string, string]): string {
  return `${n}${NBSP}${plural(n, forms)}`;
}

/** „5. decembra u 14:30" (Beograd). */
export function formatDateTime(value: string | Date): string {
  const d = toDate(value);
  const time = new Intl.DateTimeFormat("sr-RS", { timeZone: "Europe/Belgrade", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
  return `${formatDateLong(d, false)} u${NBSP}${time}`;
}

/** Veličina fajla: „12 KB", „3,4 MB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))}${NBSP}KB`;
  return `${new Intl.NumberFormat("sr-RS", { maximumFractionDigits: 1 }).format(bytes / (1024 * 1024))}${NBSP}MB`;
}

/** Trajanje videa kao „8:37". */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
