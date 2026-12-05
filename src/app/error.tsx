"use client";

import { useEffect } from "react";
import { TopBar } from "@/components/ui/TopBar";
import { ErrorState } from "@/components/ui/ErrorState";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="flex min-h-dvh flex-col bg-bg">
      <TopBar />
      <ErrorState onRetry={reset} digest={error.digest} />
    </main>
  );
}
