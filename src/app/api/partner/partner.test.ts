import { beforeEach, describe, expect, it, vi } from "vitest";
import { absorbCookies, jar, req } from "@/test/cookie-jar";

vi.mock("next/headers", async () => (await import("@/test/cookie-jar")).cookiesMock());
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const { POST: testLogin } = await import("../dev/test-login/route");
const { POST: devLogin } = await import("../dev-login/route");
const { POST: createOrder } = await import("../merch/orders/route");
const { GET: buyerOrder } = await import("../merch/orders/[id]/route");
const { GET: status } = await import("./status/route");
const { GET: consoleOrders } = await import("./orders/route");
const { PATCH: consolePatch } = await import("./orders/[id]/route");
const { POST: createKey, GET: listKeys } = await import("./keys/route");
const { DELETE: revokeKey } = await import("./keys/[id]/route");
const { GET: exportCsv } = await import("./orders/export/route");
const { GET: v1List } = await import("./v1/orders/route");
const { GET: v1One, PATCH: v1Patch } = await import("./v1/orders/[id]/route");
const { GET: v1Products, PUT: v1PutProducts } = await import("./v1/products/route");
const { resetMerchMemory } = await import("@/lib/merch/store");
const { seedMerchProducts } = await import("@/lib/merch/seed");

const mug = seedMerchProducts.find((p) => p.slug === "solja-logor")!.variants[0];
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

async function order() {
  const res = await createOrder(
    req("/api/merch/orders", {
      method: "POST",
      body: {
        items: [{ variantId: mug.id, quantity: 1 }],
        customer: { name: "Petar Petrović", phone: "064 123 4567", email: "", address: "Ulica 2", city: "Niš", postalCode: "18000", note: "" },
        paymentMethod: "cod",
        acceptTerms: true,
      },
    }),
  );
  expect(res.status).toBe(201);
  return res.json();
}

async function loginAsPartner() {
  const res = await testLogin(req("/api/dev/test-login", { method: "POST", body: { username: "test", password: "test" } }));
  absorbCookies(res);
}

beforeEach(() => {
  jar.clear();
  resetMerchMemory();
});

describe("buyer order + status token", () => {
  it("creates an order without an account; status needs the token", async () => {
    const created = await order();
    expect(created.order.status).toBe("new");
    const ok = await buyerOrder(req(created.statusPath), ctx(created.order.id));
    expect(ok.status).toBe(200);
    expect((await ok.json()).number).toBe(created.order.number);
    const bad = await buyerOrder(req(`/api/merch/orders/${created.order.id}?t=${"0".repeat(64)}`), ctx(created.order.id));
    expect(bad.status).toBe(404);
  });

  it("rejects honeypot and invalid bodies", async () => {
    const res = await createOrder(req("/api/merch/orders", { method: "POST", body: { items: [] } }));
    expect(res.status).toBe(400);
  });
});

describe("partner console access", () => {
  it("401 anonymous, 403 for a non-partner, test account is partner", async () => {
    expect((await consoleOrders(req("/api/partner/orders"))).status).toBe(401);
    const s0 = await (await status()).json();
    expect(s0.role).toBeNull();

    // Demo bez ADMIN_EMAILS: svaki demo korisnik je admin → samo čitanje.
    absorbCookies(await devLogin(req("/api/dev-login", { method: "POST", body: { email: "kupac@primer.rs" } })));
    const s1 = await (await status()).json();
    expect(s1).toMatchObject({ role: "admin", writable: false });
    const created = await order();
    const denied = await consolePatch(req(`/api/partner/orders/${created.order.id}`, { method: "PATCH", body: { status: "confirmed" } }), ctx(created.order.id));
    expect(denied.status).toBe(403);

    jar.clear();
    await loginAsPartner();
    const s2 = await (await status()).json();
    expect(s2).toMatchObject({ role: "partner", writable: true });
    const list = await (await consoleOrders(req("/api/partner/orders?status=new"))).json();
    expect(list.orders).toHaveLength(1);
    expect(list.counts.new).toBe(1);

    const shipped = await consolePatch(
      req(`/api/partner/orders/${created.order.id}`, { method: "PATCH", body: { status: "shipped", trackingNumber: "PE1", courier: "D Express" } }),
      ctx(created.order.id),
    );
    expect(shipped.status).toBe(200);
    expect((await shipped.json()).courier).toBe("D Express");
    const back = await consolePatch(req(`/api/partner/orders/${created.order.id}`, { method: "PATCH", body: { status: "new" } }), ctx(created.order.id));
    expect(back.status).toBe(409);

    const csv = await exportCsv(req("/api/partner/orders/export"));
    expect(csv.headers.get("content-type")).toContain("text/csv");
    expect(await csv.text()).toContain(created.order.number);
  });
});

describe("partner API v1", () => {
  it("requires a valid Bearer key, logs calls, supports list/get/patch and products", async () => {
    await loginAsPartner();
    const created = await order();
    const keyRes = await createKey(req("/api/partner/keys", { method: "POST", body: { name: "ERP" } }));
    expect(keyRes.status).toBe(201);
    const { key, secret } = await keyRes.json();
    jar.clear(); // API ne koristi kolačiće

    expect((await v1List(req("/api/partner/v1/orders"))).status).toBe(401);
    expect((await v1List(req("/api/partner/v1/orders", { headers: { authorization: "Bearer iap_pogresan" } }))).status).toBe(401);

    const auth = { authorization: `Bearer ${secret}` };
    const list = await v1List(req("/api/partner/v1/orders?status=new", { headers: auth }));
    expect(list.status).toBe(200);
    expect(list.headers.get("x-ratelimit-limit")).toBe("120");
    expect((await list.json()).orders[0].customer.phone).toBe("064 123 4567");
    const since = await v1List(req(`/api/partner/v1/orders?since=${encodeURIComponent(new Date(Date.now() + 60_000).toISOString())}`, { headers: auth }));
    expect((await since.json()).orders).toHaveLength(0);

    const one = await v1One(req(`/api/partner/v1/orders/${created.order.id}`, { headers: auth }), ctx(created.order.id));
    expect((await one.json()).number).toBe(created.order.number);
    const patched = await v1Patch(
      req(`/api/partner/v1/orders/${created.order.id}`, { method: "PATCH", headers: auth, body: { status: "awaiting_payment", paymentLink: "https://pay.rs/1" } }),
      ctx(created.order.id),
    );
    expect((await patched.json()).events.at(-1).actor).toBe("api");

    const products = await (await v1Products(req("/api/partner/v1/products", { headers: auth }))).json();
    expect(products.products.length).toBeGreaterThan(3);
    const put = await v1PutProducts(
      req("/api/partner/v1/products", { method: "PUT", headers: auth, body: { products: [{ slug: "solja-logor", variants: [{ sku: mug.sku, stock: 99 }] }] } }),
    );
    expect((await put.json()).products[0].variants[0].stock).toBe(99);

    await loginAsPartner();
    const keys = await (await listKeys()).json();
    expect(keys.log.length).toBeGreaterThanOrEqual(7);
    expect(JSON.stringify(keys)).not.toContain(secret);
    expect(keys.log.some((l: { status: number }) => l.status === 401)).toBe(true);
    expect((await revokeKey(req(`/api/partner/keys/${key.id}`, { method: "DELETE" }), ctx(key.id))).status).toBe(200);
    jar.clear();
    expect((await v1List(req("/api/partner/v1/orders", { headers: auth }))).status).toBe(401);
  });
});
