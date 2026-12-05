import type { BudgetCategory, TripMaterialsOverview } from "@/types";
import { sr } from "@/i18n/sr";
import { formatPrice } from "@/lib/pricing";

const ORDER: BudgetCategory[] = ["transport", "accommodation", "food", "tickets", "activities", "gear", "other"];

/** Budžet po osobi: grupe po kategoriji sa međuzbirom, ukupno na dnu. Tabela, ne kartice. */
export function BudgetTable({ materials }: { materials: TripMaterialsOverview }) {
  const groups = ORDER.map((cat) => ({
    cat,
    items: materials.budget.filter((b) => b.category === cat),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="panel p-6 md:p-8">
      <table className="w-full border-collapse text-t5 tabular-nums">
        <caption className="mb-4 text-left text-t5 text-ink-2">{sr.materials.budgetPerPerson}</caption>
        {groups.map((g) => {
          const subtotal = g.items.reduce((s, b) => s + b.amountCents, 0);
          return (
            <tbody key={g.cat} className="border-t border-hairline first-of-type:border-t-0">
              <tr>
                <th scope="rowgroup" className="pt-4 pb-1 text-left text-t5 font-semibold">
                  {sr.materials.budgetCategories[g.cat]}
                </th>
                <td className="pt-4 pb-1 text-right font-semibold">{formatPrice(subtotal)}</td>
              </tr>
              {g.items.map((b) => (
                <tr key={b.id}>
                  <td className="py-1 pr-4 align-top text-ink-2">
                    {b.label}
                    {b.dayNumber !== null && <span className="text-t6"> · {sr.materials.dayShort(b.dayNumber)}</span>}
                    {b.note && <span className="block text-t6">{b.note}</span>}
                  </td>
                  <td className="py-1 text-right align-top text-ink-2">{formatPrice(b.amountCents)}</td>
                </tr>
              ))}
              <tr aria-hidden>
                <td colSpan={2} className="pb-3" />
              </tr>
            </tbody>
          );
        })}
        <tfoot>
          <tr className="border-t border-hairline">
            <th scope="row" className="pt-4 text-left text-t4 font-semibold">
              {sr.materials.budgetTotal}
            </th>
            <td className="pt-4 text-right text-t3 font-semibold">{formatPrice(materials.budgetTotalCents)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
