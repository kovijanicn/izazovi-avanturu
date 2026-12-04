import { beforeEach, describe, expect, it } from "vitest";
import { clearOutbox, extractLinks, getOutbox, mockEmailProvider } from "./mock";
import { escapeHtml, magicLinkEmail, purchaseConfirmationEmail, refundEmail } from "./templates";
import { getEmailProvider, outboxEnabled, sendEmailSafe } from "./index";

describe("email templates", () => {
  it("escapes user-controlled text and includes the access link", () => {
    const m = purchaseConfirmationEmail({
      to: "a@b.rs",
      trip: { title: "<script>x</script>", slug: "x" },
      amountCents: 2950,
      accessLink: "https://site.rs/auth/confirm?a=1&b=2",
      loginUrl: "https://site.rs/login",
    });
    expect(m.html).not.toContain("<script>x");
    expect(m.html).toContain("&lt;script&gt;");
    expect(m.html).toContain('href="https://site.rs/auth/confirm?a=1&amp;b=2"');
    expect(m.text).toContain("https://site.rs/auth/confirm?a=1&b=2");
    expect(m.html).toContain("29,50");
    expect(m.kind).toBe("purchase_confirmation");
  });

  it("has magic link, already-owned and refund variants in Serbian", () => {
    expect(magicLinkEmail({ to: "a@b.rs", link: "https://x" }).subject).toContain("Prijava");
    expect(magicLinkEmail({ to: "a@b.rs", link: "https://x", ownedTripTitle: "Stara planina" }).subject).toContain(
      "Već imaš",
    );
    expect(refundEmail({ to: "a@b.rs", trip: { title: "T" }, amountCents: 2900 }).html).toContain("Novac je vraćen");
    expect(escapeHtml(`"'&`)).toBe("&quot;&#39;&amp;");
  });
});

describe("mock email provider", () => {
  beforeEach(() => clearOutbox());

  it("stores emails newest first with extracted links", async () => {
    await mockEmailProvider.send(magicLinkEmail({ to: "a@b.rs", link: "https://x.rs/l?a=1&b=2" }));
    await mockEmailProvider.send(magicLinkEmail({ to: "c@d.rs", link: "https://y.rs" }));
    const box = getOutbox();
    expect(box.map((e) => e.to)).toEqual(["c@d.rs", "a@b.rs"]);
    expect(box[1].links).toContain("https://x.rs/l?a=1&b=2");
    expect(extractLinks('<a href="https://a">x</a><a href="https://a">y</a>')).toEqual(["https://a"]);
  });

  it("is the default provider without RESEND_API_KEY and the outbox is enabled outside production", async () => {
    expect(getEmailProvider().name).toBe("mock");
    expect(outboxEnabled()).toBe(true);
    expect(await sendEmailSafe(magicLinkEmail({ to: "a@b.rs", link: "https://x" }))).toBe(true);
    expect(getOutbox()).toHaveLength(1);
  });
});
