// k6 load test: početak akcije, do 1000 istovremenih posetilaca.
//
// Pokretanje (protiv staging-a, NIKAD protiv produkcije bez dogovora):
//   k6 run -e BASE_URL=https://staging.izazoviavanturu.rs load-test/sale.js
// Lokalno (posle `npm run build && npm start`):
//   k6 run -e BASE_URL=http://localhost:3000 load-test/sale.js
// Opciono: -e SLUGS=rosa-khutor,stara-planina  -e AUTH_COOKIE="ia_demo_user=k6%40test.rs"
//
// Bez AUTH_COOKIE checkout vraća 401 (očekivano: meri auth granu bez opterećenja provajdera).
// Sa demo kolačićem (lokalno, mock) ili Supabase sesijskim kolačićem (staging) meri ceo checkout;
// na staging-u koristi PAYMENT_PROVIDER=mock ili Lemon Squeezy test mode.
import http from "k6/http";
import { check, group, sleep } from "k6";

const BASE_URL = (__ENV.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const SLUGS = (__ENV.SLUGS || "rosa-khutor,stara-planina,balkanski-road-trip,gruzija-kazbegi,kirgistan-pamir").split(",");
const AUTH_COOKIE = __ENV.AUTH_COOKIE || "";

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
    "http_req_duration{kind:checkout}": ["p(95)<1500"],
    checks: ["rate>0.99"],
  },
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export default function sale() {
  group("browse", () => {
    const home = http.get(`${BASE_URL}/`, { tags: { kind: "page", name: "/" } });
    check(home, { "home 200": (r) => r.status === 200 });
    sleep(1 + Math.random() * 2);

    const slug = pick(SLUGS);
    const trip = http.get(`${BASE_URL}/trip/${slug}`, { tags: { kind: "page", name: "/trip/[slug]" } });
    check(trip, { "trip 200": (r) => r.status === 200 });
    sleep(2 + Math.random() * 3);
  });

  // ~5% posetilaca klikne „Kupi".
  if (Math.random() < 0.05) {
    group("checkout", () => {
      const headers = { "Content-Type": "application/json" };
      if (AUTH_COOKIE) headers.Cookie = AUTH_COOKIE;
      const res = http.post(`${BASE_URL}/api/checkout`, JSON.stringify({ slug: pick(SLUGS) }), {
        headers,
        tags: { kind: "checkout", name: "/api/checkout" },
        // 401 (nije prijavljen) i 409 (već kupljeno) su očekivani odgovori, ne greške.
        responseCallback: http.expectedStatuses(200, 401, 409),
      });
      check(res, {
        "checkout ok": (r) => (AUTH_COOKIE ? r.status === 200 || r.status === 409 : r.status === 401),
      });
    });
  }

  sleep(1);
}
