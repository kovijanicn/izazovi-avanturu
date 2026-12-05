import { initBotId } from "botid/client/core";

// Vercel BotID (nevidljiva provera protiv botova). Uključuje se sa NEXT_PUBLIC_BOTID_ENABLED=1;
// server proverava presudu u `src/lib/protection/bot.ts`. Lokalno (development) BotID ne radi ništa.
if (process.env.NEXT_PUBLIC_BOTID_ENABLED === "1") {
  initBotId({
    protect: [
      { path: "/api/auth/magic-link", method: "POST" },
      { path: "/api/checkout", method: "POST" },
      { path: "/api/dev/test-login", method: "POST" },
      { path: "/api/dev-login", method: "POST" },
      { path: "/api/materials/*", method: "GET" },
      { path: "/api/materials/*/day/*", method: "GET" },
      { path: "/api/materials/*/video/*", method: "GET" },
      { path: "/api/materials/*/pdf", method: "POST" },
      { path: "/api/merch/orders", method: "POST" },
    ],
  });
}
