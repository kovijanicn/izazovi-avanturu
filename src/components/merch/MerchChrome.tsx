import { TopBar } from "@/components/ui/TopBar";
import { Footer } from "@/components/ui/Footer";
import { CartButton } from "./CartButton";

/** Okvir merch stranica: gornja traka sa korpom, sadržaj, futer; na telefonu prostor za donji prekidač. */
export function MerchChrome({
  children,
  switcher = false,
  bottomBar,
  className = "",
}: {
  children: React.ReactNode;
  switcher?: boolean;
  /** Lepljiva traka na dnu do ove tačke preloma: futer dobija prostor ispod. */
  bottomBar?: "md" | "lg";
  className?: string;
}) {
  const footerPad = switcher
    ? "max-md:pb-[calc(var(--safe-bottom)+88px)]"
    : bottomBar === "md"
      ? "pb-[calc(var(--safe-bottom)+104px)] md:pb-[calc(var(--safe-bottom)+16px)]"
      : bottomBar === "lg"
        ? "pb-[calc(var(--safe-bottom)+104px)] lg:pb-[calc(var(--safe-bottom)+16px)]"
        : "";
  return (
    <main className={`flex min-h-dvh flex-col bg-bg ${className}`}>
      <TopBar actions={<CartButton />} />
      <div className="flex-1">{children}</div>
      <Footer className={footerPad} />
    </main>
  );
}
