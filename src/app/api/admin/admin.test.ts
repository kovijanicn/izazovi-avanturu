import { beforeEach, describe, expect, it, vi } from "vitest";
import { jar, req } from "@/test/cookie-jar";

vi.mock("next/headers", async () => (await import("@/test/cookie-jar")).cookiesMock());
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { GET: status } = await import("./status/route");
const trips = await import("./trips/route");
const one = await import("./trips/[id]/route");
const mats = await import("./trips/[id]/materials/route");
const { DEMO_USER_COOKIE, encodeDemoUser } = await import("@/lib/demo");
const { resetDemoStore } = await import("@/lib/db/demo-store");
const { getPublishedTrips, getTripBySlug } = await import("@/lib/db/trips");
const { getMaterialsPreview } = await import("@/lib/db/materials");
const { adminEmails, isAdminEmail } = await import("@/lib/admin");
const { revalidatePath } = await import("next/cache");

const ROSA = "7b1e9f3a-1c2d-4e5f-8a9b-000000000001";
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const login = () => jar.set(DEMO_USER_COOKIE, encodeDemoUser("admin@example.com"));

describe("admin API (demo memory)", () => {
  beforeEach(() => {
    jar.clear();
    resetDemoStore();
  });

  it("status and auth checks", async () => {
    expect(await (await status()).json()).toMatchObject({ isAdmin: false, mode: "demo-memory", writable: true });
    expect((await trips.GET()).status).toBe(401);
    login();
    expect(await (await status()).json()).toMatchObject({ isAdmin: true });
    expect((await trips.GET()).status).toBe(200);
  });

  it("ADMIN_EMAILS parsing and matching", () => {
    expect(adminEmails(" A@x.rs, b@y.rs;c@z.rs ")).toEqual(["a@x.rs", "b@y.rs", "c@z.rs"]);
    expect(isAdminEmail("B@Y.rs", ["b@y.rs"])).toBe(true);
    expect(isAdminEmail("other@y.rs", ["b@y.rs"])).toBe(false);
    expect(isAdminEmail(null, ["b@y.rs"])).toBe(false);
  });

  it("updates a trip, unpublishes it and revalidates pages", async () => {
    login();
    const res = await one.PATCH(req("/x", { method: "PATCH", body: { title: "Rosa Khutor 2027", published: false } }), ctx(ROSA));
    expect(res.status).toBe(200);
    expect((await res.json()).title).toBe("Rosa Khutor 2027");
    expect(revalidatePath).toHaveBeenCalledWith("/trip/rosa-khutor");
    expect(await getTripBySlug("rosa-khutor")).toBeNull();
    expect((await getPublishedTrips()).some((t) => t.id === ROSA)).toBe(false);
    expect((await (await trips.GET()).json()).find((t: { id: string }) => t.id === ROSA).published).toBe(false);
  });

  it("validates input and rejects sale >= price and duplicate slugs", async () => {
    login();
    const bad = await one.PATCH(req("/x", { method: "PATCH", body: { priceCents: -5 } }), ctx(ROSA));
    expect(bad.status).toBe(400);
    expect((await bad.json()).issues[0].path).toBe("priceCents");
    const sale = await one.PATCH(req("/x", { method: "PATCH", body: { salePriceCents: 99999 } }), ctx(ROSA));
    expect(sale.status).toBe(400);
    const dup = await one.PATCH(req("/x", { method: "PATCH", body: { slug: "stara-planina" } }), ctx(ROSA));
    expect(dup.status).toBe(409);
    expect((await one.GET(req("/x"), ctx("nope"))).status).toBe(404);
  });

  it("creates and deletes a trip", async () => {
    login();
    const existing = await (await one.GET(req("/x"), ctx(ROSA))).json();
    const input = { ...existing, slug: "novo-putovanje", title: "Novo" };
    delete input.id;
    const created = await trips.POST(req("/x", { method: "POST", body: input }));
    expect(created.status).toBe(201);
    const trip = await created.json();
    expect(await getTripBySlug("novo-putovanje")).not.toBeNull();
    expect((await one.DELETE(req("/x", { method: "DELETE" }), ctx(trip.id))).status).toBe(200);
    expect(await getTripBySlug("novo-putovanje")).toBeNull();
  });

  it("replaces materials and the public preview reflects it", async () => {
    login();
    const m = await (await mats.GET(req("/x"), ctx(ROSA))).json();
    expect(m.days).toHaveLength(8);
    const next = { ...m, previewDay: 2, days: m.days.slice(0, 2), videos: [] };
    const res = await mats.PUT(req("/x", { method: "PUT", body: next }), ctx(ROSA));
    expect(res.status).toBe(200);
    const saved = await res.json();
    expect(saved.days).toHaveLength(2);
    expect(saved.days[0].id).not.toBe(m.days[0].id);
    const preview = await getMaterialsPreview("rosa-khutor");
    expect(preview?.previewDay).toBe(2);
    expect(preview?.counts.days).toBe(2);
    expect(preview?.counts.videos).toBe(0);

    const dupDays = { ...m, days: [m.days[0], m.days[0]] };
    expect((await mats.PUT(req("/x", { method: "PUT", body: dupDays }), ctx(ROSA))).status).toBe(400);
  });
});
