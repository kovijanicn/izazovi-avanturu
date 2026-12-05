import { beforeEach, describe, expect, it } from "vitest";
import { req } from "@/test/cookie-jar";
import { clearOutbox, mockEmailProvider } from "@/lib/email/mock";
import { magicLinkEmail } from "@/lib/email/templates";
import { DELETE, GET } from "./route";
import { GET as one } from "./[id]/route";
import { GET as preview } from "../email-preview/route";

describe("dev outbox", () => {
  beforeEach(() => clearOutbox());

  it("lists, renders and clears emails", async () => {
    await mockEmailProvider.send(magicLinkEmail({ to: "a@b.rs", link: "https://x.rs/l" }));
    const list = await (await GET()).json();
    expect(list.emails).toHaveLength(1);
    const html = await one(req("/x"), { params: Promise.resolve({ id: "latest" }) });
    expect(html.headers.get("content-type")).toContain("text/html");
    expect(await html.text()).toContain("https://x.rs/l");
    expect((await one(req("/x"), { params: Promise.resolve({ id: "nope" }) })).status).toBe(404);
    await DELETE();
    expect((await (await GET()).json()).emails).toHaveLength(0);
  });

  it("previews every template", async () => {
    for (const kind of ["purchase_confirmation", "magic_link", "already_owned", "refund"]) {
      const res = await preview(req(`/api/dev/email-preview?kind=${kind}`));
      expect(await res.text()).toContain("Izazovi avanturu");
    }
  });
});
