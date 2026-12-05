"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AdminMaterials, AdminTrip, AdminTripInput } from "@/types";
import { sr } from "@/i18n/sr";
import { formatPrice } from "@/lib/pricing";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { btnPrimary, btnSecondary } from "@/components/ui/button";
import { useToast } from "@/components/ui/Toast";
import { AdminShell } from "./AdminShell";
import { AdminPanel, Field, inputCls } from "./ui";

const f = sr.admin.fields;

type Form = {
  title: string;
  slug: string;
  country: string;
  region: string;
  dateLabel: string;
  summary: string;
  coverImage: string;
  youtubeUrl: string;
  sortOrder: string;
  published: boolean;
  price: string;
  salePrice: string;
  saleEndsAt: string;
  agencyPrice: string;
  diyBudget: string;
  descriptionMd: string;
  includes: string;
  gallery: string;
  stats: string;
};

type Issues = Record<string, string>;

const EMPTY: Form = {
  title: "",
  slug: "",
  country: "",
  region: "",
  dateLabel: "",
  summary: "",
  coverImage: "/images/trips/",
  youtubeUrl: "",
  sortOrder: "100",
  published: false,
  price: "29",
  salePrice: "",
  saleEndsAt: "",
  agencyPrice: "0",
  diyBudget: "0",
  descriptionMd: "",
  includes: "",
  gallery: "",
  stats: "[]",
};

const euros = (cents: number | null) => (cents === null ? "" : String(cents / 100));
const toCents = (v: string) => Math.round(Number(v.replace(",", ".")) * 100);
const lines = (v: string) =>
  v
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
/** ISO → vrednost za <input type="datetime-local"> (lokalno vreme). */
function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromTrip(t: AdminTrip): Form {
  return {
    title: t.title,
    slug: t.slug,
    country: t.country,
    region: t.region,
    dateLabel: t.dateLabel,
    summary: t.summary,
    coverImage: t.coverImage,
    youtubeUrl: t.youtubeUrl ?? "",
    sortOrder: String(t.sortOrder),
    published: t.published,
    price: euros(t.priceCents),
    salePrice: euros(t.salePriceCents),
    saleEndsAt: toLocalInput(t.saleEndsAt),
    agencyPrice: euros(t.agencyPriceCents),
    diyBudget: euros(t.diyBudgetCents),
    descriptionMd: t.descriptionMd,
    includes: t.includes.join("\n"),
    gallery: t.gallery.join("\n"),
    stats: JSON.stringify(t.stats, null, 2),
  };
}

/** Polja forme → telo zahteva. Greške u JSON-u vraća kao `issues` (pre slanja). */
function toInput(form: Form): { input: AdminTripInput } | { issues: Issues } {
  let stats: AdminTripInput["stats"];
  try {
    stats = JSON.parse(form.stats || "[]");
  } catch {
    return { issues: { stats: sr.admin.invalidJson } };
  }
  return {
    input: {
      title: form.title,
      slug: form.slug,
      country: form.country,
      region: form.region,
      dateLabel: form.dateLabel,
      summary: form.summary,
      coverImage: form.coverImage,
      youtubeUrl: form.youtubeUrl.trim() || null,
      sortOrder: Number(form.sortOrder) || 0,
      published: form.published,
      priceCents: toCents(form.price),
      salePriceCents: form.salePrice.trim() ? toCents(form.salePrice) : null,
      saleEndsAt: form.saleEndsAt ? new Date(form.saleEndsAt).toISOString() : null,
      agencyPriceCents: toCents(form.agencyPrice),
      diyBudgetCents: toCents(form.diyBudget),
      descriptionMd: form.descriptionMd,
      includes: lines(form.includes),
      gallery: lines(form.gallery),
      stats,
    },
  };
}

/** API putanje (`salePriceCents`) → ključevi forme (`salePrice`). */
const PATH_TO_FIELD: Record<string, keyof Form> = {
  priceCents: "price",
  salePriceCents: "salePrice",
  agencyPriceCents: "agencyPrice",
  diyBudgetCents: "diyBudget",
};

type IssueBody = { error: string; issues?: { path: (string | number)[] | string; message: string }[] };

function issuesFrom(body: IssueBody | null): Issues {
  const out: Issues = {};
  for (const i of body?.issues ?? []) {
    const head = String(Array.isArray(i.path) ? i.path[0] : String(i.path).split(".")[0]);
    out[PATH_TO_FIELD[head] ?? head] = i.message;
  }
  return out;
}

function Editor({ id, writable }: { id: string; writable: boolean }) {
  const isNew = id === "new";
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState<Form | null>(isNew ? EMPTY : null);
  const [trip, setTrip] = useState<AdminTrip | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [issues, setIssues] = useState<Issues>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [materials, setMaterials] = useState<AdminMaterials | null>(null);
  const [materialsText, setMaterialsText] = useState("");
  const [materialsError, setMaterialsError] = useState<string[]>([]);
  const [materialsBusy, setMaterialsBusy] = useState(false);

  const load = useCallback(async () => {
    if (isNew) return;
    setLoadError(false);
    try {
      const [t, m] = await Promise.all([
        fetch(`/api/admin/trips/${id}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
        fetch(`/api/admin/trips/${id}/materials`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
      ]);
      setTrip(t as AdminTrip);
      setForm(fromTrip(t as AdminTrip));
      setMaterials(m as AdminMaterials);
      setMaterialsText(JSON.stringify(m, null, 2));
    } catch {
      setLoadError(true);
    }
  }, [id, isNew]);

  useEffect(() => {
    void load();
  }, [load]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
    if (issues[key]) {
      setIssues((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    const built = toInput(form);
    if ("issues" in built) return setIssues(built.issues);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(isNew ? "/api/admin/trips" : `/api/admin/trips/${id}`, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(built.input),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        if (body?.error === "slug_taken") setIssues({ slug: sr.admin.slugTaken });
        else if (body?.error === "invalid_body") {
          setIssues(issuesFrom(body));
          setError(sr.admin.invalid);
        } else setError(sr.admin.error);
        return;
      }
      const saved = body as AdminTrip;
      toast.show({ title: sr.admin.saved });
      if (isNew) router.replace(`/admin/${saved.id}`);
      else {
        setTrip(saved);
        setForm(fromTrip(saved));
      }
    } catch {
      setError(sr.admin.error);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(sr.admin.deleteConfirm)) return;
    const res = await fetch(`/api/admin/trips/${id}`, { method: "DELETE" });
    if (res.ok) return router.replace("/admin");
    const body = await res.json().catch(() => null);
    setError(body?.error === "has_purchases" ? sr.admin.hasPurchases : sr.admin.error);
  }

  async function saveMaterials() {
    let parsed: AdminMaterials;
    try {
      parsed = JSON.parse(materialsText);
    } catch {
      return setMaterialsError([sr.admin.invalidJson]);
    }
    setMaterialsBusy(true);
    setMaterialsError([]);
    try {
      const res = await fetch(`/api/admin/trips/${id}/materials`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        const list = (body as IssueBody | null)?.issues?.map(
          (i) => `${Array.isArray(i.path) ? i.path.join(".") : i.path}: ${i.message}`,
        );
        return setMaterialsError(list?.length ? list : [sr.admin.error]);
      }
      setMaterials(body as AdminMaterials);
      setMaterialsText(JSON.stringify(body, null, 2));
      toast.show({ title: sr.admin.materialsSaved });
    } catch {
      setMaterialsError([sr.admin.error]);
    } finally {
      setMaterialsBusy(false);
    }
  }

  if (loadError) {
    return (
      <div className="panel p-6">
        <p role="alert" className="text-t4">
          {sr.admin.error}
        </p>
        <button type="button" onClick={() => void load()} className={`${btnSecondary} mt-4`}>
          {sr.account.retry}
        </button>
      </div>
    );
  }
  if (!form) return <div role="status" aria-label={sr.admin.loading} className="panel h-96" />;

  const text = (key: keyof Form, label: string, type = "text") => (
    <Field label={label} error={issues[key]}>
      {(p) => (
        <input
          {...p}
          type={type}
          value={form[key] as string}
          onChange={(e) => set(key, e.target.value as Form[typeof key])}
          disabled={!writable}
          className={`${inputCls} h-12 tabular-nums`}
        />
      )}
    </Field>
  );
  const area = (key: keyof Form, label: string, rows: number, mono = false) => (
    <Field label={label} error={issues[key]}>
      {(p) => (
        <textarea
          {...p}
          rows={rows}
          value={form[key] as string}
          onChange={(e) => set(key, e.target.value as Form[typeof key])}
          disabled={!writable}
          className={`${inputCls} py-3 ${mono ? "font-mono text-t5" : ""}`}
        />
      )}
    </Field>
  );

  return (
    <>
      <Link href="/admin" className="-ml-1 inline-flex h-11 items-center gap-1 text-t5 text-ink-2 hover:text-ink">
        <ChevronLeftIcon className="size-5" />
        {sr.admin.back}
      </Link>
      <h1 className="mt-2 px-1 text-t2 font-semibold md:text-d2">{isNew ? sr.admin.newTrip : trip?.title}</h1>
      {trip && (
        <div className="mt-2 flex flex-wrap gap-x-4 px-1">
          <Link href={`/trip/${trip.slug}`} target="_blank" className="flex h-11 items-center text-t5 text-ink-2 hover:text-ink">
            {sr.admin.viewTrip}
          </Link>
          <Link
            href={`/moja-putovanja/${trip.slug}`}
            target="_blank"
            className="flex h-11 items-center text-t5 text-ink-2 hover:text-ink"
          >
            {sr.admin.viewMaterials}
          </Link>
        </div>
      )}

      <form onSubmit={save} noValidate className="mt-6 space-y-4">
        <AdminPanel title={sr.admin.sections.basics}>
          <div className="grid gap-4 md:grid-cols-2">
            {text("title", f.title)}
            {text("slug", f.slug)}
            {text("country", f.country)}
            {text("region", f.region)}
            {text("dateLabel", f.dateLabel)}
            {text("sortOrder", f.sortOrder, "number")}
          </div>
          {area("summary", f.summary, 2)}
          {text("coverImage", f.coverImage)}
          {text("youtubeUrl", f.youtubeUrl)}
          <label className="flex min-h-12 items-center gap-3 text-t4">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => set("published", e.target.checked)}
              disabled={!writable}
              className="size-5 accent-[var(--ink)]"
            />
            {f.published}
          </label>
        </AdminPanel>

        <AdminPanel title={sr.admin.sections.prices}>
          <div className="grid gap-4 md:grid-cols-2">
            {text("price", f.price, "number")}
            {text("salePrice", f.salePrice, "number")}
            {text("saleEndsAt", f.saleEndsAt, "datetime-local")}
            <div />
            {text("agencyPrice", f.agencyPrice, "number")}
            {text("diyBudget", f.diyBudget, "number")}
          </div>
        </AdminPanel>

        <AdminPanel title={sr.admin.sections.content}>
          {area("descriptionMd", f.descriptionMd, 10)}
          {area("includes", f.includes, 5)}
          {area("gallery", f.gallery, 3, true)}
        </AdminPanel>

        <AdminPanel title={sr.admin.sections.stats}>{area("stats", f.stats, 8, true)}</AdminPanel>

        {error && (
          <p role="alert" className="px-1 text-t5 text-danger">
            {error}
          </p>
        )}
        {writable && (
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={busy} className={btnPrimary}>
              {busy ? sr.admin.saving : isNew ? sr.admin.create : sr.admin.save}
            </button>
            {!isNew && (
              <button type="button" onClick={() => void remove()} className={`${btnSecondary} text-danger`}>
                {sr.admin.delete}
              </button>
            )}
          </div>
        )}
      </form>

      {!isNew && materials && (
        <div className="mt-12">
          <AdminPanel title={sr.admin.sections.materials}>
            <div>
              <p className="text-t5 font-semibold">{sr.admin.daysPreview(materials.days.length)}</p>
              <ol className="mt-2 divide-y divide-hairline">
                {materials.days.map((d) => (
                  <li key={d.id ?? d.dayNumber} className="flex items-baseline gap-4 py-2 text-t5">
                    <span className="w-8 shrink-0 text-ink-2 tabular-nums">{d.dayNumber}.</span>
                    <span className="min-w-0 flex-1">{d.title}</span>
                    <span className="shrink-0 text-ink-2 tabular-nums">{formatPrice(d.costCents)}</span>
                  </li>
                ))}
              </ol>
            </div>
            <Field label={f.materialsJson} error={materialsError[0]}>
              {(p) => (
                <textarea
                  {...p}
                  rows={20}
                  spellCheck={false}
                  value={materialsText}
                  onChange={(e) => setMaterialsText(e.target.value)}
                  disabled={!writable}
                  className={`${inputCls} py-3 font-mono text-t6`}
                />
              )}
            </Field>
            {materialsError.length > 1 && (
              <ul className="space-y-1 text-t6 text-danger">
                {materialsError.slice(1).map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            )}
            {writable && (
              <button type="button" onClick={() => void saveMaterials()} disabled={materialsBusy} className={btnSecondary}>
                {materialsBusy ? sr.admin.saving : sr.admin.saveMaterials}
              </button>
            )}
          </AdminPanel>
        </div>
      )}
    </>
  );
}

export function AdminTripEditor({ id }: { id: string }) {
  return <AdminShell next={`/admin/${id}`}>{(status) => <Editor id={id} writable={status.writable} />}</AdminShell>;
}
