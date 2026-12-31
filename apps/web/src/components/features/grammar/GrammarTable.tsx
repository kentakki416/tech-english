import type { GrammarRun } from "@repo/api-schema"

import { HorizontalScrollArea } from "@/components/ui/HorizontalScrollArea"
import { buildGrammarTableLabel, hasRowHeaderColumn } from "@/features/grammar/grammar-table"
import { defineClassNames } from "@/libs/class-names"

import { GrammarRuns } from "./GrammarRuns"

/**
 * md 未満でも 3 列の表が 375px の画面の枠（317px）に収まるよう、見出しを折り返し、見出しと本文のセルの左右の余白を 8px にする
 */
const COLUMN_HEADER_CLASS = defineClassNames("border-b border-paper-edge px-2 py-2 align-bottom font-bold md:px-3 md:whitespace-nowrap")

/**
 * md 未満で折り返す行の見出しが 1 文字ずつに折れないよう、本文の列と同じ最小幅を付ける
 */
const ROW_HEADER_CLASS = defineClassNames("min-w-20 px-2 py-2 align-top font-bold md:min-w-0 md:px-3 md:whitespace-nowrap")

/**
 * 本文の列の最小幅は、語が 1 文字ずつに折れない幅。md 未満は 3 列が枠に収まる 80px まで下げる
 */
const BODY_CELL_CLASS = defineClassNames("min-w-20 px-2 py-2 align-top md:min-w-28 md:px-3")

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
                : <th key={index} className={COLUMN_HEADER_CLASS} scope="col"><GrammarRuns runs={runs} /></th>,
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-t border-paper-edge">
              {row.map((runs, cellIndex) =>
                hasRowHeaders && cellIndex === 0
                  ? <th key={cellIndex} className={ROW_HEADER_CLASS} scope="row"><GrammarRuns runs={runs} /></th>
                  : <td key={cellIndex} className={BODY_CELL_CLASS}><GrammarRuns runs={runs} /></td>,
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </HorizontalScrollArea>
  )
}
