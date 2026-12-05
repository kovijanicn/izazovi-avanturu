"use client";

import { useRouter } from "next/navigation";
import { LoginForm } from "./LoginForm";

/** Samostalna prijava (/login): magic link na mejl, Google. */
export function LoginScreen({ next, error }: { next: string; error: string | null }) {
  const router = useRouter();
  return <LoginForm next={next} initialError={error} onSignedIn={() => router.replace(next)} />;
}
