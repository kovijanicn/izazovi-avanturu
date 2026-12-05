"use client";

import { useRouter } from "next/navigation";
import { LoginForm } from "./LoginForm";
import { TestLoginForm } from "./TestLoginForm";

/** Samostalna prijava (/login): magic link na mejl, Google, a u demo režimu i test nalog. */
export function LoginScreen({ next, error }: { next: string; error: string | null }) {
  const router = useRouter();
  return (
    <>
      <LoginForm next={next} initialError={error} onSignedIn={() => router.replace(next)} />
      <TestLoginForm next={next} />
    </>
  );
}
