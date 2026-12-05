// k6 load test: početak akcije, do 1000 istovremenih posetilaca.
//
// Pokretanje (protiv staging-a, NIKAD protiv produkcije bez dogovora):
//   k6 run -e BASE_URL=https://staging.izazoviavanturu.rs load-test/sale.js
// Lokalno (posle `npm run build && npm start`, bez ključeva = demo + mock):
//   k6 run -e BASE_URL=http://localhost:3000 load-test/sale.js
// Opcije:
//   -e SLUGS=rosa-khutor,stara-planina
//   -e CODE=PRVIH100                 kod za popust u quote/checkout (podrazumevano bez koda)
//   -e COMPLETE=1                    gost posle checkout-a otvara mock complete (samo PAYMENT_PROVIDER=mock)
//   -e AUTH_COOKIE="ia_demo_user=..." meri i stari tok (prijavljen korisnik, bez email-a)
//
// Tok kupca (B1): početna → putovanje (+ javni pregled materijala) → quote → checkout SAMO SA EMAILOM.
// Ograničenje zahteva (B7) vraća 429 posle 10 checkout-a/min sa iste IP adrese. Sa jedne mašine
// to je očekivano: 429 se broji posebno (metric `rate_limited`), ne kao greška. Za merenje celog
// checkout-a na staging-u postavi RATE_LIMIT_DISABLED=1 na serveru (pa vrati posle testa).
// Na staging-u koristi PAYMENT_PROVIDER=mock ili Lemon Squeezy test mode.
import http from "k6/http";
import { check, group, sleep } from "k6";
import { Counter } from "k6/metrics";

const BASE_URL = (__ENV.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const SLUGS = (__ENV.SLUGS || "rosa-khutor,stara-planina,balkanski-road-trip,gruzija-kazbegi,kirgistan-pamir").split(",");
const AUTH_COOKIE = __ENV.AUTH_COOKIE || "";
const CODE = __ENV.CODE || "";
const COMPLETE = __ENV.COMPLETE === "1";

const rateLimited = new Counter("rate_limited");
const checkouts = new Counter("checkouts_ok");

export const options = {
  scenarios: {
    sale: {
      executor: "ramping-vus",
      startVUs: 0,
      stages: [
        { duration: "1m", target: 200 },
        { duration: "2m", target: 1000 }, // objava akcije
        { duration: "3m", target: 1000 }, // vrhunac
        { duration: "1m", target: 0 },
      ],
      gracefulRampDown: "30s",
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    "http_req_duration{kind:page}": ["p(95)<800"],
    "http_req_duration{kind:api-static}": ["p(95)<500"],
    "http_req_duration{kind:checkout}": ["p(95)<1500"],
    checks: ["rate>0.99"],
  },
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const json = { "Content-Type": "application/json" };
const count429 = (r) => {
  if (r.status === 429) rateLimited.add(1);
};

export default function sale() {
  const slug = pick(SLUGS);

  group("browse", () => {
    const home = http.get(`${BASE_URL}/`, { tags: { kind: "page", name: "/" } });
    check(home, { "home 200": (r) => r.status === 200 });
    sleep(1 + Math.random() * 2);

    const trip = http.get(`${BASE_URL}/trip/${slug}`, { tags: { kind: "page", name: "/trip/[slug]" } });
    check(trip, { "trip 200": (r) => r.status === 200 });
    const preview = http.get(`${BASE_URL}/api/materials/${slug}/preview`, {
      tags: { kind: "api-static", name: "/api/materials/[slug]/preview" },
    });
    check(preview, { "preview 200": (r) => r.status === 200 });
    sleep(2 + Math.random() * 3);
  });

  // ~5% posetilaca klikne „Kupi".
  if (Math.random() < 0.05) {
    group("checkout", () => {
      const quote = http.post(`${BASE_URL}/api/checkout/quote`, JSON.stringify({ slug, ...(CODE ? { code: CODE } : {}) }), {
        headers: json,
        tags: { kind: "checkout", name: "/api/checkout/quote" },
        responseCallback: http.expectedStatuses(200, 429),
      });
      count429(quote);
      check(quote, { "quote ok": (r) => r.status === 200 || r.status === 429 });
      sleep(2 + Math.random() * 4); // kupac kuca email

      const headers = { ...json };
      const body = { slug, ...(CODE ? { code: CODE } : {}) };
      if (AUTH_COOKIE) headers.Cookie = AUTH_COOKIE;
      else body.email = `k6+${__VU}-${__ITER}-${Date.now()}@example.com`;

      const res = http.post(`${BASE_URL}/api/checkout`, JSON.stringify(body), {
        headers,
        tags: { kind: "checkout", name: "/api/checkout" },
        // 409 (već kupljeno) i 429 (limiter) su očekivani odgovori, ne greške.
        responseCallback: http.expectedStatuses(200, 409, 429),
      });
      count429(res);
      check(res, { "checkout ok": (r) => [200, 409, 429].includes(r.status) });

      if (res.status === 200) {
        checkouts.add(1);
        if (COMPLETE) {
          const url = res.json("checkoutUrl");
          const done = http.get(url, { redirects: 0, tags: { kind: "checkout", name: "/api/mock-checkout/complete" } });
          check(done, { "mock complete 303": (r) => r.status === 303 });
        }
      }
    });
  }

  sleep(1);
}
