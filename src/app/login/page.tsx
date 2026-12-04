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
    <main className="relative isolate min-h-dvh bg-bg">
      <TopBar />
      <div className="mx-auto mt-8 max-w-[440px] px-4 md:mt-16">
        <div className="panel p-6 md:p-8">
          {error && (
            <p role="alert" className="mb-4 text-t5 text-danger">
              {sr.checkout.error}
            </p>
          )}
          <LoginScreen next={target} />
        </div>
      </div>
    </main>
  );
}
