import type { Metadata } from "next";
import { getPublishedTrips } from "@/lib/db/trips";
import { sr } from "@/i18n/sr";
import { TopBar } from "@/components/ui/TopBar";
import { Footer } from "@/components/ui/Footer";
import { AccountView, type AccountTrip } from "@/components/account/AccountView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: sr.account.title, robots: { index: false } };

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string; check_email?: string; trip?: string; unlocked?: string; unlock_error?: string }>;
}) {
  const { success, error, check_email: checkEmail, trip, unlocked, unlock_error: unlockError } = await searchParams;
  const trips: AccountTrip[] = (await getPublishedTrips()).map((t) => ({
    id: t.id,
    slug: t.slug,
    title: t.title,
    region: t.region,
    coverImage: t.coverImage,
  }));

  return (
    <main className="relative isolate flex clean-page min-h-dvh flex-col bg-bg">
      <TopBar />
      <AccountView
        trips={trips}
        success={success === "1"}
        checkEmail={checkEmail === "1"}
        purchasedSlug={trip ?? null}
        error={Boolean(error)}
        unlocked={unlocked === "1"}
        unlockError={unlockError === "1"}
      />
      <Footer className="mt-auto pt-20 max-md:px-5 max-md:pb-[calc(var(--safe-bottom)+88px)]" />
    </main>
  );
}
