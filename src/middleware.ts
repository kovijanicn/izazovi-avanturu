import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Osvežava Supabase sesiju (kolačiće) samo na rutama kojima treba korisnik.
 * Početna i /trip/* nisu u matcher-u, pa ostaju statičke i ne zovu bazu.
 */
export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return NextResponse.next();
  // Javni pregled materijala je keširan i ne treba mu sesija.
  if (request.nextUrl.pathname.endsWith("/preview")) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: [
    "/account/:path*",
    "/checkout/:path*",
    "/login",
    "/moja-putovanja/:path*",
    "/admin/:path*",
    "/partner/:path*",
    "/api/me",
    "/api/checkout",
    "/api/materials/:path*",
    "/api/admin/:path*",
    "/api/partner/:path*",
    "/api/account/:path*",
    "/api/downloads/:path*",
  ],
};
