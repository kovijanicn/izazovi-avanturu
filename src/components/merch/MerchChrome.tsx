import { TopBar } from "@/components/ui/TopBar";
import { Footer } from "@/components/ui/Footer";
import { CartButton } from "./CartButton";
import { MerchSwitcher } from "./MerchSwitcher";

/** Okvir merch stranica: gornja traka sa korpom, sadržaj, futer; opciono plutajući prekidač „Rute | Merch". */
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
    ? "pb-[calc(var(--safe-bottom)+88px)]" // isto na telefonu (PhoneTabs) i desktopu (MerchSwitcher)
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
      {switcher && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--safe-bottom)+16px)] z-30 hidden justify-center md:flex md:bottom-[calc(var(--safe-bottom)+24px)]">
          <MerchSwitcher active="merch" className="pointer-events-auto" />
        </div>
      )}
    </main>
  );
}
