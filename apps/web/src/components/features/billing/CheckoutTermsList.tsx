import type { CheckoutTermsRow } from "@/features/billing/checkout"

/**
 * 申し込みの内容の行（項目名と内容）を並べる。内容の strongText は本文と同じ大きさの太字で初めに出し、text をその次の行に続ける
 */
export function CheckoutTermsList({ rows }: { rows: CheckoutTermsRow[] }) {
  return (
    <dl className="divide-y divide-line">
      {rows.map(row => (
        <div key={row.label} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[9rem_1fr] sm:gap-4">
          <dt className="text-sm font-semibold text-fg-muted">{row.label}</dt>
          <dd className="text-sm/relaxed text-pretty text-fg">
            {row.strongText !== null && <strong className="block font-bold">{row.strongText}</strong>}
            {row.text}
          </dd>
        </div>
      ))}
    </dl>
  )
}
