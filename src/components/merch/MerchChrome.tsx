import { TopBar } from "@/components/ui/TopBar";
import { Footer } from "@/components/ui/Footer";
import { CartButton } from "./CartButton";

/** Okvir merch stranica: gornja traka sa korpom, sadržaj, futer. */
export function MerchChrome({
  children,
  bottomBar,
  className = "",
}: {
  children: React.ReactNode;
  /** Lepljiva traka na dnu do ove tačke preloma: futer dobija prostor ispod. */
  bottomBar?: "md" | "lg";
  className?: string;
}) {
  const footerPad =
    bottomBar === "md"
      ? "pb-[calc(var(--safe-bottom)+104px)] md:pb-[calc(var(--safe-bottom)+16px)]"
      : bottomBar === "lg"
        ? "pb-[calc(var(--safe-bottom)+104px)] lg:pb-[calc(var(--safe-bottom)+16px)]"
        : undefined;
  return (
    <main className={`flex min-h-dvh flex-col bg-bg ${className}`}>
      <TopBar actions={<CartButton />} tabs={!bottomBar} />
      <div className="flex-1">{children}</div>
      <Footer pad={footerPad} className="mt-12" />
    </main>
  );
}
