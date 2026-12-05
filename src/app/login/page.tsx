import type { Metadata } from "next";
import { sanitizeNextPath } from "@/lib/auth";
import { sr } from "@/i18n/sr";
import { TopBar } from "@/components/ui/TopBar";
import { Footer } from "@/components/ui/Footer";
import { LoginScreen } from "@/components/checkout/LoginScreen";

export const metadata: Metadata = { title: sr.login.title, robots: { index: false } };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const target = sanitizeNextPath(next, "/account");

  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-bg">
      <TopBar />
      <div className="mx-auto mt-8 w-full max-w-[440px] px-4 md:mt-16">
        <div className="panel p-6 md:p-8">
          <LoginScreen
            next={target}
            error={error === "link_expired" ? sr.login.linkExpired : error ? sr.login.authError : null}
          />
        </div>
      </div>
      <Footer className="mt-auto pt-20" />
    </main>
  );
}
