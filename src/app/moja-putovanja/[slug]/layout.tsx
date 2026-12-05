import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { buildOverview, loadMaterialsForUser } from "@/lib/db/materials";
import { guardMaterials } from "@/lib/protection/guard";
import { getTripBySlug } from "@/lib/db/trips";
import { sr } from "@/i18n/sr";
import { TopBar } from "@/components/ui/TopBar";
import { LockIcon } from "@/components/ui/icons";
import { btnPrimary } from "@/components/ui/button";
import { MaterialsShell } from "@/components/materials/MaterialsShell";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };
type LayoutProps = Params & { children: React.ReactNode };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const trip = await getTripBySlug(slug);
  return { title: trip?.title ?? sr.account.myTrips, robots: { index: false, follow: false } };
}

/**
 * Zaštićena platforma materijala: bez prijave → /login, bez kupovine → 403 ekran sa ponudom,
 * zaključan nalog → ekran za otključavanje. Sa servera stiže samo pregled (bez teksta dana).
 * Layout ostaje montiran dok se ide kroz korake (/priprema, /dan/[n], /ruta), pa se pregled i
 * učitani dani ne traže ponovo; koji korak se prikazuje, čita klijent iz URL-a.
 */
export default async function MaterialsLayout({ params, children }: LayoutProps) {
  const { slug } = await params;
  const path = `/moja-putovanja/${slug}`;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(path)}`);

  const [result, trip] = await Promise.all([loadMaterialsForUser(slug, user.id), getTripBySlug(slug)]);
  if (result.status === "not_found" || !trip) notFound();

  if (result.status === "forbidden") {
    return (
      <main className="flex min-h-dvh flex-col bg-bg">
        <TopBar />
        <div className="m-auto w-full max-w-sm px-6 py-20 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-fill">
            <LockIcon className="size-6" />
          </span>
          <p className="mt-4 text-t5 text-ink-2 tabular-nums">403</p>
          <h1 className="mt-1 text-t2 font-semibold">{sr.materials.forbiddenTitle}</h1>
          <p className="mt-2 text-t5 text-ink-2">{sr.materials.forbiddenText}</p>
          <Link href={`/trip/${trip.slug}`} className={`${btnPrimary} mt-6`}>
            {sr.materials.forbiddenCta}
          </Link>
          <p className="mt-6 text-t5 text-ink-2">{sr.materials.otherAccount}</p>
          <Link
            href={`/login?next=${encodeURIComponent(path)}`}
            className="mt-1 inline-flex h-11 items-center text-t5 text-ink underline-offset-4 hover:underline"
          >
            {sr.materials.signInOther}
          </Link>
        </div>
      </main>
    );
  }

  const viewTrip = { slug: trip.slug, title: trip.title, coverImage: trip.coverImage, gallery: trip.gallery };
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const origin = host ? `${h.get("x-forwarded-proto") ?? "http"}://${host}` : undefined;
  const guard = await guardMaterials({ user, headers: h, kind: "page", tripId: result.head.id, origin });
  if (!guard.ok && "locked" in guard)
    return (
      <MaterialsShell materials={null} trip={viewTrip} userId={user.id} initialLock={guard.locked}>
        {children}
      </MaterialsShell>
    );

  return (
    <MaterialsShell materials={await buildOverview(result, user)} trip={viewTrip} userId={user.id}>
      {children}
    </MaterialsShell>
  );
}
