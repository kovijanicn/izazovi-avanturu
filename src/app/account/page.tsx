import type { Metadata } from "next";
import { getPublishedTrips } from "@/lib/db/trips";
import { sr } from "@/i18n/sr";
import { TopBar } from "@/components/ui/TopBar";
import { AccountView, type AccountTrip } from "@/components/account/AccountView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: sr.account.title, robots: { index: false } };

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>;
}) {
  const { success, error } = await searchParams;
  const trips: AccountTrip[] = (await getPublishedTrips()).map((t) => ({
    id: t.id,
    slug: t.slug,
    title: t.title,
    region: t.region,
    coverImage: t.coverImage,
  }));

  return (
    <main className="relative isolate min-h-dvh bg-[radial-gradient(ellipse_at_top,#26262c_0%,#0b0b0d_60%)] pb-[calc(var(--safe-bottom)+32px)]">
      <TopBar />
      <AccountView trips={trips} success={success === "1"} error={Boolean(error)} />
    </main>
  );
}
