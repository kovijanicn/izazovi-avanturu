import type { Metadata } from "next";
import { merch } from "@/i18n/sr-merch";
import { MerchChrome } from "@/components/merch/MerchChrome";
import { CartView } from "@/components/merch/CartView";

export const metadata: Metadata = { title: merch.cart.title, robots: { index: false, follow: false } };

export default function CartPage() {
  return (
    <MerchChrome bottomBar="lg">
      <div className="mx-auto w-full max-w-[1080px] px-4 pt-6 pb-12 md:px-8 md:pt-12 lg:pb-24">
        <h1 className="px-1 text-t2 font-semibold md:text-d2">{merch.cart.title}</h1>
        <CartView />
      </div>
    </MerchChrome>
  );
}
