"use client";

import { useEffect, useState } from "react";
import type { AdminStatus } from "@/types";

export function useAdminStatus() {
  const [status, setStatus] = useState<AdminStatus | null | "error">(null);
  useEffect(() => {
    fetch("/api/admin/status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((s: AdminStatus) => setStatus(s))
      .catch(() => setStatus("error"));
  }, []);
  return status;
}
