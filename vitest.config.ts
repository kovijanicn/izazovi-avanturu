import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Testovi rade bez Supabase-a (in-memory skladište) i sa poznatim webhook ključem.
    env: {
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
      SUPABASE_SERVICE_ROLE_KEY: "",
      PAYMENT_PROVIDER: "mock",
      LEMONSQUEEZY_WEBHOOK_SECRET: "test-webhook-secret",
      // Limiter se testira posebno (rate-limit.test.ts, `force: true`).
      RATE_LIMIT_DISABLED: "1",
      ADMIN_EMAILS: "",
      RESEND_API_KEY: "",
    },
  },
});
