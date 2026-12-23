import type { GetUserPlanResponse, PlanResponse } from "@repo/api-schema"

import { buildPlanComparisonRows, formatPlanName } from "@/features/plan/plan-page"

/**
 * プラン（plans の順）を列に、できることの違いを行にした比較の表。今のプラン（currentPlan）の列は地の色と「今のプラン」の札で示す
 */
export function PlanComparisonTable({ currentPlan, labelledBy, plans }: {
  currentPlan: PlanResponse
  /**
   * 表の名前にする見出しの id
   */
  labelledBy: string
  plans: GetUserPlanResponse["plans"]
}) {
  const rows = buildPlanComparisonRows(plans)

  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
      <table aria-labelledby={labelledBy} className="w-full table-fixed border-collapse text-sm">
        <thead>
          <tr className="border-b border-line">
            <td className="w-[34%] sm:w-[40%]" />
            {plans.map(({ plan }) => (
              <th key={plan} className={`px-2 py-3 text-center sm:px-3 ${plan === currentPlan ? "bg-select-wash" : ""}`} scope="col">
                <span className="block text-base font-bold text-fg">{formatPlanName(plan)}</span>
                {plan === currentPlan && <span className="mt-1 inline-block rounded-full bg-select px-2 py-0.5 text-xs font-semibold text-on-select">今のプラン</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.label} className="border-b border-line last:border-b-0">
              <th className="py-4 pr-2 pl-4 text-left align-top font-normal sm:pr-4" scope="row">
                <span className="block font-semibold text-fg">{row.label}</span>
                <span className="mt-1 block text-xs text-fg-muted [word-break:auto-phrase]">{row.note}</span>
              </th>
              {row.cells.map(cell => (
                <td key={cell.plan} className={`px-2 py-4 text-center align-top font-semibold text-fg [word-break:auto-phrase] sm:px-3 ${cell.plan === currentPlan ? "bg-select-wash" : ""}`}>
                  {cell.text}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
