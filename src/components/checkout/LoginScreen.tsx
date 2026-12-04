"use client";

import { useRouter } from "next/navigation";
import { LoginForm } from "./LoginForm";

/** Samostalna prijava (/login): cilj greške iz auth callback-a. */
export function LoginScreen({ next }: { next: string }) {
  const router = useRouter();
  return <LoginForm next={next} onSignedIn={() => router.replace(next)} />;
}
