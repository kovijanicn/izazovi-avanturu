import type { Metadata } from "next";
import { sanitizeNextPath } from "@/lib/auth";
import { sr } from "@/i18n/sr";
import { TopBar } from "@/components/ui/TopBar";
import { LoginScreen } from "@/components/checkout/LoginScreen";

export const metadata: Metadata = { title: sr.checkout.loginTitle, robots: { index: false } };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const target = sanitizeNextPath(next, "/account");

  return (
    <main className="relative isolate min-h-dvh bg-[radial-gradient(ellipse_at_top,#26262c_0%,#0b0b0d_60%)]">
      <TopBar />
      <div className="mx-auto mt-10 max-w-[440px] px-4 md:mt-20">
        <div className="glass-strong rounded-[var(--radius-sheet)] bg-[#141418]/70 p-6 md:p-7">
          {error && (
            <p role="alert" className="mb-4 text-[13px] text-[#ff9a8a]">
              {sr.checkout.error}
            </p>
          )}
          <LoginScreen next={target} />
        </div>
      </div>
    </main>
  );
}
