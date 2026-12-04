import type { Trip } from "@/types";
import { seedTrips } from "./seed-data";
import { seedMaterials, type SeedMaterials } from "./seed-materials";

/**
 * Skladište bez Supabase-a: kopija seed podataka u memoriji procesa.
 * Admin API (demo) menja ovu kopiju; izmene nestaju posle restarta servera i nisu
 * deljene između serverless instanci.
 */
export type StoredTrip = Trip & { published: boolean };

interface DemoStore {
  trips: StoredTrip[];
  materials: SeedMaterials[];
}

const g = globalThis as typeof globalThis & { __iaDemoStore?: DemoStore };

const fresh = (): DemoStore => structuredClone({
  trips: seedTrips.map((t) => ({ ...t, published: true })),
  materials: seedMaterials,
});

export function demoStore(): DemoStore {
  return (g.__iaDemoStore ??= fresh());
}

/** Vraća seed stanje (testovi). */
export function resetDemoStore(): void {
  g.__iaDemoStore = fresh();
}
