import type { ReactNode } from "react"

import type { CheckoutTermsRow } from "@/features/billing/checkout"

/**
 * 数字と、その後の単位（「2027年3月29日」「1 回目」「980 円」「7 日間」）のまとまり
 */
const NUMBER_WITH_UNIT_PATTERN = /(?:\d[\d,:]*[ \u00a0]?(?:か月|[年月日時分円回人])[目間]?)+/g

/**
 * 文を、数字と単位のまとまりが行で分かれないように出す。まとまりだけを改行しない span で包み、文字はそのまま出す
 */
function TextWithUnbrokenNumbers({ text }: { text: string }) {
  const parts: ReactNode[] = []
  let lastIndex = 0
  for (const match of text.matchAll(NUMBER_WITH_UNIT_PATTERN)) {
    parts.push(text.slice(lastIndex, match.index))
    parts.push(<span key={match.index} className="whitespace-nowrap">{match[0]}</span>)
    lastIndex = match.index + match[0].length
  }
  parts.push(text.slice(lastIndex))
  return <>{parts}</>
}

/**
 * 申し込みの内容の行（項目名と内容）を並べる。内容の strongText は本文と同じ大きさの太字で初めに出し、text をその次の行に続ける。
 * どちらも数字と単位のまとまり（「2027年3月29日」「980 円」）を行で分けない
 */
export function CheckoutTermsList({ rows }: { rows: CheckoutTermsRow[] }) {
  return (
    <dl className="divide-y divide-line">
      {rows.map(row => (
        <div key={row.label} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[9rem_1fr] sm:gap-4">
          <dt className="text-sm font-semibold text-fg-muted">{row.label}</dt>
          <dd className="text-sm/relaxed text-pretty text-fg">
            {row.strongText !== null && <strong className="block font-bold"><TextWithUnbrokenNumbers text={row.strongText} /></strong>}
            {row.text !== null && <TextWithUnbrokenNumbers text={row.text} />}
          </dd>
        </div>
      ))}
    </dl>
  )
}
