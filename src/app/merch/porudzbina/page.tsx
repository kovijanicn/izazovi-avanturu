import type { Metadata } from "next";
import { merch } from "@/i18n/sr-merch";
import { MerchChrome } from "@/components/merch/MerchChrome";
import { CheckoutForm } from "@/components/merch/CheckoutForm";

export const metadata: Metadata = { title: merch.checkout.meta, robots: { index: false, follow: false } };

export default function MerchCheckoutPage() {
  return (
    <MerchChrome>
      <div className="mx-auto w-full max-w-[1080px] px-4 pt-6 pb-24 md:px-8 md:pt-12">
        <h1 className="px-1 text-t2 font-semibold md:text-d2">{merch.checkout.title}</h1>
        <CheckoutForm />
      </div>
    </MerchChrome>
  );
}
