import { NextResponse } from "next/server";
import type { z } from "zod";
import { zodIssues } from "@/lib/validation/admin";
import { CartChangedError, OrderUpdateError } from "./orders";
import { MerchStoreError } from "./store";

const NO_STORE = { "Cache-Control": "no-store" };

export const invalid = (error?: z.ZodError) =>
  NextResponse.json({ error: "invalid_body", issues: error ? zodIssues(error) : [] }, { status: 400, headers: NO_STORE });

/** Greške merch servisa → HTTP (zajedničko za konzolu, API v1 i kupca). */
export function merchErrorResponse(err: unknown): NextResponse {
  if (err instanceof CartChangedError) {
    return NextResponse.json({ error: "cart_changed", quote: err.quote }, { status: 409, headers: NO_STORE });
  }
  if (err instanceof OrderUpdateError) {
    const status = { not_found: 404, invalid_transition: 409, tracking_required: 400, payment_method_unavailable: 422 }[err.code];
    return NextResponse.json({ error: err.code }, { status, headers: NO_STORE });
  }
  if (err instanceof MerchStoreError) {
    const status = { not_found: 404, slug_taken: 409, read_only: 503, has_orders: 409 }[err.code];
    return NextResponse.json({ error: err.code }, { status, headers: NO_STORE });
  }
  if (err instanceof Error && err.name === "ValidationError") {
    return NextResponse.json({ error: "invalid_body", issues: [{ path: "", message: err.message }] }, { status: 400, headers: NO_STORE });
  }
  console.error("merch error:", (err as Error).message);
  return NextResponse.json({ error: "store_failed" }, { status: 500, headers: NO_STORE });
}
