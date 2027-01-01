import type { GrammarRun } from "@repo/api-schema"

import { HorizontalScrollArea } from "@/components/ui/HorizontalScrollArea"
import { buildGrammarTableLabel, hasRowHeaderColumn } from "@/features/grammar/grammar-table"
import { defineClassNames } from "@/libs/class-names"

import { GrammarRuns } from "./GrammarRuns"

/**
 * md 未満は左右の余白を 8px に詰め、3 列の表を 375px の画面で枠に収める。見出しと本文で同じ値にして、文字の左端をそろえる
 */
const CELL_PADDING_CLASS = defineClassNames("px-2 py-2 md:px-3")

/**
 * md 未満は見出しを折り返し、長い見出しで列が広がらないようにする。語の途中で折れないよう、文節の切れ目で行の長さをそろえて折る
 */
const HEADER_WRAP_CLASS = defineClassNames("[text-wrap-style:balance] [word-break:auto-phrase] md:whitespace-nowrap")

const COLUMN_HEADER_CLASS = defineClassNames(`border-b border-paper-edge align-bottom font-bold ${HEADER_WRAP_CLASS} ${CELL_PADDING_CLASS}`)

/**
 * md 未満で折り返す行の見出しが 1 文字ずつに折れないよう、本文の列と同じ最小幅を付ける
 */
const ROW_HEADER_CLASS = defineClassNames(`min-w-20 align-top font-bold md:min-w-0 ${HEADER_WRAP_CLASS} ${CELL_PADDING_CLASS}`)

/**
 * 本文の列の最小幅は、語が 1 文字ずつに折れない幅。md 未満は 80px まで下げる
 */
const BODY_CELL_CLASS = defineClassNames(`min-w-20 align-top md:min-w-28 ${CELL_PADDING_CLASS}`)

/**
 * 教材の表を、見出しの行と本文の行で描く。見出しの行の左上が空の表は、左の列を行の見出しにする
 */
export function GrammarTable({ header, rows, sectionHeading }: { header: GrammarRun[][], rows: GrammarRun[][][], sectionHeading: string | undefined }) {
  const hasRowHeaders = hasRowHeaderColumn(header)
  return (
    <HorizontalScrollArea ignoreBlankEdges className="mt-5" frameClassName="rounded-control border border-paper-edge" ground="paper" label={buildGrammarTableLabel(header, sectionHeading)}>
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
