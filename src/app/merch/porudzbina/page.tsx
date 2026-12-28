import type { Metadata } from "next";
import { merch } from "@/i18n/sr-merch";
import { MerchChrome } from "@/components/merch/MerchChrome";
import { CheckoutForm } from "@/components/merch/CheckoutForm";

export const metadata: Metadata = { title: merch.checkout.meta, robots: { index: false, follow: false } };

export default function MerchCheckoutPage() {
  return (
    <MerchChrome>
      <div className="mx-auto w-full max-w-[1080px] px-5 pt-6 pb-24 md:px-8 md:pt-12">
        <h1 className="text-[36px] leading-[1.05] font-semibold tracking-[-0.02em] md:text-d2">{merch.checkout.title}</h1>
        <CheckoutForm />
      </div>
    </MerchChrome>
  );
}
