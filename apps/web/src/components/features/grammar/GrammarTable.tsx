import type { GrammarRun } from "@repo/api-schema"

import { HorizontalScrollArea } from "@/components/ui/HorizontalScrollArea"
import { buildGrammarTableLabel, hasRowHeaderColumn } from "@/features/grammar/grammar-table"

import { GrammarRuns } from "./GrammarRuns"

/**
 * 教材の表を、見出しの行と本文の行で描く。見出しの行の左上が空の表は、左の列を行の見出しにする
 */
export function GrammarTable({ header, rows, sectionHeading }: { header: GrammarRun[][], rows: GrammarRun[][][], sectionHeading: string | undefined }) {
  const hasRowHeaders = hasRowHeaderColumn(header)
  return (
    <HorizontalScrollArea className="mt-5" frameClassName="rounded-control border border-paper-edge" ground="paper" label={buildGrammarTableLabel(header, sectionHeading)}>
      <table className="w-full border-collapse text-left text-[15px] leading-[1.7] text-ink">
        <thead className="bg-paper-deep">
          <tr>
            {header.map((runs, index) =>
              hasRowHeaders && index === 0
                ? <td key={index} className="border-b border-paper-edge" />
                : <th key={index} className="border-b border-paper-edge px-3 py-2 align-bottom font-bold whitespace-nowrap" scope="col"><GrammarRuns runs={runs} /></th>,
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-t border-paper-edge">
              {row.map((runs, cellIndex) =>
                hasRowHeaders && cellIndex === 0
                  ? <th key={cellIndex} className="px-3 py-2 align-top font-bold whitespace-nowrap" scope="row"><GrammarRuns runs={runs} /></th>
                  : <td key={cellIndex} className="min-w-28 px-3 py-2 align-top"><GrammarRuns runs={runs} /></td>,
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </HorizontalScrollArea>
  )
}
