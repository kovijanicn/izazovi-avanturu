"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MerchProduct, MerchProductInput, MerchVariant } from "@/types";
import { partner as t } from "@/i18n/sr-merch";
import { ChevronLeftIcon, CloseIcon, ExternalIcon, PlusIcon } from "@/components/ui/icons";
import { btnPrimary, btnSecondary } from "@/components/ui/button";
import { useToast } from "@/components/ui/Toast";
import { AdminPanel, Field, inputCls } from "@/components/admin/ui";
import { ApiFail, api } from "./api";
import { LoadError, usePartnerStatus } from "./PartnerShell";

const p = t.products;

type VariantRow = { id?: string; sku: string; color: string; size: string; stock: string; madeToOrder: boolean; price: string; active: boolean };
type Draft = {
  name: string;
  slug: string;
  description: string;
  details: string;
  price: string;
  sortOrder: string;
  active: boolean;
  colors: string;
  sizes: string;
  images: string;
  chart: string;
  chartNote: string;
  variants: VariantRow[];
};

const toRsd = (cents: number | null) => (cents === null ? "" : String(cents / 100));
const toCents = (v: string) => Math.round(Number(v.replace(/\s/g, "").replace(",", ".")) * 100);
const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "dj")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

function toDraft(x: MerchProduct | null): Draft {
  if (!x) {
    return {
      name: "",
      slug: "",
      description: "",
      details: "",
      price: "",
      sortOrder: "0",
      active: false,
      colors: "",
      sizes: "",
      images: "",
      chart: "",
      chartNote: "",
      variants: [{ sku: "", color: "", size: "", stock: "0", madeToOrder: false, price: "", active: true }],
    };
  }
  return {
    name: x.name,
    slug: x.slug,
    description: x.description,
    details: x.details.join("\n"),
    price: toRsd(x.priceCents),
    sortOrder: String(x.sortOrder),
    active: x.active,
    colors: x.colors.map((c) => `${c.key}; ${c.label}; ${c.hex}`).join("\n"),
    sizes: x.sizes.join(", "),
    images: x.images.map((i) => [i.url, i.alt, i.color ?? ""].join("; ").replace(/; $/, "")).join("\n"),
    chart: x.sizeChart ? [x.sizeChart.columns.join(", "), ...x.sizeChart.rows.map((r) => `${r.size}: ${r.values.join(", ")}`)].join("\n") : "",
    chartNote: x.sizeChart?.note ?? "",
    variants: x.variants.map((v: MerchVariant) => ({
      id: v.id,
      sku: v.sku,
      color: v.color ?? "",
      size: v.size ?? "",
      stock: v.stock === null ? "" : String(v.stock),
      madeToOrder: v.madeToOrder,
      price: toRsd(v.priceCents),
      active: v.active,
    })),
  };
}

const lines = (s: string) =>
  s
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

function toInput(d: Draft): MerchProductInput {
  const colors = lines(d.colors).map((l) => {
    const [key = "", label = "", hex = ""] = l.split(";").map((x) => x.trim());
    return { key, label: label || key, hex };
  });
  const chartLines = lines(d.chart);
  return {
    slug: d.slug.trim(),
    name: d.name.trim(),
    description: d.description.trim(),
    details: lines(d.details),
    priceCents: toCents(d.price || "0"),
    currency: "RSD",
    colors,
    sizes: d.sizes
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    variants: d.variants.map((v) => ({
      ...(v.id ? { id: v.id } : {}),
      sku: v.sku.trim(),
      color: v.color || null,
      size: v.size || null,
      stock: v.madeToOrder || v.stock.trim() === "" ? null : Number(v.stock),
      madeToOrder: v.madeToOrder,
      priceCents: v.price.trim() ? toCents(v.price) : null,
      active: v.active,
    })),
    images: lines(d.images).map((l) => {
      const [url = "", alt = "", color = ""] = l.split(";").map((x) => x.trim());
      return { url, alt, color: color || null };
    }),
    sizeChart:
      chartLines.length > 1
        ? {
            columns: chartLines[0].split(",").map((c) => c.trim()).filter(Boolean),
            rows: chartLines.slice(1).map((r) => {
              const [size, vals = ""] = r.split(":");
              return { size: size.trim(), values: vals.split(",").map((v) => Number(v.trim())).filter((n) => !Number.isNaN(n)) };
            }),
            note: d.chartNote.trim() || null,
          }
        : null,
    active: d.active,
    sortOrder: Number(d.sortOrder) || 0,
  };
}

/** Uređivanje proizvoda: osnovno, boje/veličine, varijante sa zalihama, slike, tabela veličina. */
export function PartnerProductEditor({ id }: { id: string | null }) {
  const status = usePartnerStatus();
  const router = useRouter();
  const toast = useToast();
  const [draft, setDraft] = useState<Draft | null | "error">(id ? null : toDraft(null));
  const [tick, setTick] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const ro = !status.writable;

  useEffect(() => {
    if (!id) return;
    api<MerchProduct>(`/api/partner/products/${id}`)
      .then((x) => setDraft(toDraft(x)))
      .catch(() => setDraft("error"));
  }, [id, tick]);

  if (draft === null) return <div role="status" aria-label={t.loading} className="panel h-96" />;
  if (draft === "error") return <LoadError onRetry={() => setTick((n) => n + 1)} />;
  const d = draft;
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft({ ...d, [k]: v });
  const setV = (i: number, patch: Partial<VariantRow>) => set("variants", d.variants.map((v, j) => (j === i ? { ...v, ...patch } : v)));
  const colorKeys = lines(d.colors).map((l) => l.split(";")[0].trim());
  const sizes = d.sizes.split(",").map((s) => s.trim()).filter(Boolean);

  function generate() {
    const cs = colorKeys.length ? colorKeys : [""];
    const ss = sizes.length ? sizes : [""];
    const base = (d.slug || slugify(d.name)).toUpperCase().slice(0, 12) || "SKU";
    const rows: VariantRow[] = [];
    for (const c of cs)
      for (const s of ss) {
        const old = d.variants.find((v) => v.color === c && v.size === s);
        rows.push(old ?? { sku: [base, c.toUpperCase().slice(0, 3), s].filter(Boolean).join("-"), color: c, size: s, stock: "0", madeToOrder: false, price: "", active: true });
      }
    set("variants", rows);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (ro || saving) return;
    setErrors({});
    setBanner(null);
    setSaving(true);
    try {
      const body = toInput(d);
      const saved = id
        ? await api<MerchProduct>(`/api/partner/products/${id}`, { method: "PUT", body })
        : await api<MerchProduct>("/api/partner/products", { method: "POST", body });
      toast.show({ title: t.saved });
      if (!id) router.replace(`/partner/proizvodi/${saved.id}`);
      else setDraft(toDraft(saved));
    } catch (x) {
      if (x instanceof ApiFail && x.body.error === "slug_taken") setErrors({ slug: p.slugTaken });
      else if (x instanceof ApiFail && x.body.issues?.length) {
        const map: Record<string, string> = {};
        for (const i of x.body.issues) {
          const key = i.path.startsWith("variants") ? "variants" : i.path.startsWith("sizeChart") ? "chart" : i.path.split(".")[0] || "form";
          map[key] ??= i.path.startsWith("variants.") ? `${i.path.split(".")[1] ? `#${Number(i.path.split(".")[1]) + 1}: ` : ""}${i.message}` : i.message;
        }
        setErrors(map);
        setBanner(t.invalid);
      } else setBanner(t.error);
    }
    setSaving(false);
  }

  async function remove() {
    if (!id || !window.confirm(p.deleteConfirm)) return;
    try {
      await api(`/api/partner/products/${id}`, { method: "DELETE" });
      router.replace("/partner/proizvodi");
    } catch (x) {
      setBanner(x instanceof ApiFail && x.body.error === "has_orders" ? p.hasOrders : t.error);
    }
  }

  const input = (k: "name" | "slug" | "price" | "sortOrder", label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field label={label} error={errors[k === "price" ? "priceCents" : k]}>
      {(pp) => (
        <input
          {...pp}
          {...extra}
          value={d[k]}
          disabled={ro}
          onChange={(e) => {
            const v = e.target.value;
            if (k === "name" && !id && (d.slug === "" || d.slug === slugify(d.name))) setDraft({ ...d, name: v, slug: slugify(v) });
            else set(k, v);
          }}
          className={`${inputCls} h-12`}
        />
      )}
    </Field>
  );
  const area = (k: "description" | "details" | "colors" | "images" | "chart", label: string, rows: number, mono = false) => (
    <Field label={label} error={errors[k === "chart" ? "chart" : k]}>
      {(pp) => (
        <textarea
          {...pp}
          rows={rows}
          value={d[k]}
          disabled={ro}
          onChange={(e) => set(k, e.target.value)}
          className={`${inputCls} py-3 ${mono ? "font-mono text-t6" : ""}`}
        />
      )}
    </Field>
  );
  const cell = "h-11 w-full rounded-[var(--radius-control)] bg-fill px-3 text-t5 text-ink focus:shadow-[inset_0_0_0_2px_var(--ink)] focus:outline-none light:bg-bg disabled:opacity-60";

  return (
    <form onSubmit={save} noValidate>
      <Link href="/partner/proizvodi" className="-ml-1 inline-flex h-11 items-center gap-1 px-1 text-t5 text-ink-2 hover:text-ink">
        <ChevronLeftIcon className="size-4" />
        {p.back}
      </Link>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-4 px-1">
        <h1 className="text-t2 font-semibold md:text-d3">{d.name || p.new}</h1>
        {id && d.slug && (
          <Link href={`/merch/${d.slug}`} target="_blank" className="inline-flex h-11 items-center gap-2 text-t5 text-ink-2 hover:text-ink">
            {p.view}
            <ExternalIcon className="size-4" />
          </Link>
        )}
      </div>

      <div className="mt-6 space-y-6">
        <AdminPanel title={p.sections.basics}>
          <div className="grid gap-4 md:grid-cols-2">
            {input("name", p.fields.name)}
            {input("slug", p.fields.slug, { spellCheck: false })}
          </div>
          {area("description", p.fields.description, 3)}
          {area("details", p.fields.details, 4)}
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {input("price", p.fields.price, { inputMode: "decimal" })}
            {input("sortOrder", p.fields.sortOrder, { inputMode: "numeric" })}
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-t4">
            <input type="checkbox" checked={d.active} disabled={ro} onChange={(e) => set("active", e.target.checked)} className="size-5 accent-[var(--ink)]" />
            {p.fields.active}
          </label>
        </AdminPanel>

        <AdminPanel title={p.sections.options}>
          {area("colors", p.fields.colors, 3, true)}
          <Field label={p.fields.sizes} error={errors.sizes}>
            {(pp) => <input {...pp} value={d.sizes} disabled={ro} onChange={(e) => set("sizes", e.target.value)} className={`${inputCls} h-12`} />}
          </Field>
        </AdminPanel>

        <AdminPanel title={p.sections.variants}>
          {errors.variants && (
            <p role="alert" className="text-t5 text-danger">
              {errors.variants}
            </p>
          )}
          <div className="-mx-2 overflow-x-auto px-2">
            <table className="w-full min-w-[760px] border-separate border-spacing-y-2 text-left">
              <thead className="text-t6 text-ink-2">
                <tr>
                  <th className="px-1 font-normal">{p.variant.sku}</th>
                  <th className="px-1 font-normal">{p.variant.color}</th>
                  <th className="px-1 font-normal">{p.variant.size}</th>
                  <th className="px-1 font-normal">{p.variant.stock}</th>
                  <th className="px-1 font-normal">{p.variant.mto}</th>
                  <th className="px-1 font-normal">{p.variant.price}</th>
                  <th className="px-1 font-normal">{p.variant.active}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {d.variants.map((v, i) => (
                  <tr key={v.id ?? `n${i}`}>
                    <td className="w-[180px] px-1">
                      <input aria-label={p.variant.sku} value={v.sku} disabled={ro} onChange={(e) => setV(i, { sku: e.target.value })} className={`${cell} font-mono text-t6`} />
                    </td>
                    <td className="w-[120px] px-1">
                      <select aria-label={p.variant.color} value={v.color} disabled={ro} onChange={(e) => setV(i, { color: e.target.value })} className={cell}>
                        <option value="">—</option>
                        {colorKeys.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </td>
                    <td className="w-[90px] px-1">
                      <select aria-label={p.variant.size} value={v.size} disabled={ro} onChange={(e) => setV(i, { size: e.target.value })} className={cell}>
                        <option value="">—</option>
                        {sizes.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td className="w-[90px] px-1">
                      <input
                        aria-label={p.variant.stock}
                        inputMode="numeric"
                        value={v.madeToOrder ? "" : v.stock}
                        disabled={ro || v.madeToOrder}
                        onChange={(e) => setV(i, { stock: e.target.value.replace(/\D/g, "") })}
                        className={`${cell} tabular-nums`}
                      />
                    </td>
                    <td className="px-1 text-center">
                      <input type="checkbox" aria-label={p.variant.mto} checked={v.madeToOrder} disabled={ro} onChange={(e) => setV(i, { madeToOrder: e.target.checked })} className="size-5 accent-[var(--ink)]" />
                    </td>
                    <td className="w-[120px] px-1">
                      <input aria-label={p.variant.price} inputMode="decimal" value={v.price} disabled={ro} onChange={(e) => setV(i, { price: e.target.value })} className={`${cell} tabular-nums`} />
                    </td>
                    <td className="px-1 text-center">
                      <input type="checkbox" aria-label={p.variant.active} checked={v.active} disabled={ro} onChange={(e) => setV(i, { active: e.target.checked })} className="size-5 accent-[var(--ink)]" />
                    </td>
                    <td className="px-1">
                      {!ro && (
                        <button
                          type="button"
                          aria-label={p.removeVariant}
                          onClick={() => set("variants", d.variants.filter((_, j) => j !== i))}
                          className="grid size-11 place-items-center rounded-[var(--radius-control)] text-ink-2 hover:bg-fill hover:text-ink"
                        >
                          <CloseIcon className="size-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!ro && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={generate} className={`${btnSecondary} h-11 px-4 text-t5`}>
                {p.generate}
              </button>
              <button
                type="button"
                onClick={() => set("variants", [...d.variants, { sku: "", color: colorKeys[0] ?? "", size: sizes[0] ?? "", stock: "0", madeToOrder: false, price: "", active: true }])}
                className={`${btnSecondary} h-11 px-4 text-t5`}
              >
                <PlusIcon className="size-4" />
                {p.addVariant}
              </button>
            </div>
          )}
        </AdminPanel>

        <AdminPanel title={p.sections.images}>{area("images", p.fields.images, 5, true)}</AdminPanel>

        <AdminPanel title={p.sections.sizeChart}>
          {area("chart", p.fields.sizeChart, 6, true)}
          <Field label={p.fields.sizeChartNote}>
            {(pp) => <input {...pp} value={d.chartNote} disabled={ro} onChange={(e) => set("chartNote", e.target.value)} className={`${inputCls} h-12`} />}
          </Field>
        </AdminPanel>

        {banner && (
          <p role="alert" className="panel p-4 text-t5 text-danger">
            {banner}
          </p>
        )}
        {!ro && (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button type="submit" disabled={saving} className={btnPrimary}>
              {saving ? t.saving : id ? t.save : p.create}
            </button>
            {id && (
              <button type="button" onClick={remove} className="flex h-11 items-center px-2 text-t5 text-danger">
                {p.delete}
              </button>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
