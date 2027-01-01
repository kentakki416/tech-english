import type { ReactNode } from "react"

import { NowrapHyphenText } from "./NowrapHyphenText"
import { PAPER_MARK_CLASS } from "./paper-mark-class-name"

/**
 * 紙の上に出すインラインコードを、生成りの地・墨色の文字で描く。ハイフンの後で折らない語（`--verbose`・`13-1` など）は、ハイフンの後で行を分けない
 */
function InkCode({ children, className = "" }: { children: string, className?: string }) {
  return <code className={`rounded-[3px] bg-paper-edge/60 px-1 py-px font-code text-[0.88em] text-ink ${className}`}><NowrapHyphenText text={children} /></code>
}

/**
 * 教材の文の中のコードを描く。isOnPaper なら紙の上の墨色、そうでなければ暗い地のコードにし、isBold ならコードだけを太字に、isHighlighted ならコードだけを例文の学ぶ部分の蛍光ペンで囲む。
 * before・after（コードの直前の開き括弧と直後の閉じ括弧・句読点）はコードと同じ箱に入れる。箱は行に入らなければ丸ごと次の行へ送り、
 * 空白を含む語句が 1 行より長いときだけ語の間で折り返す（折り返した各行にも地の色と余白を付ける）。canBreakBeforeAfter なら、語句と after を合わせて行の幅を超えるとき、
 * 超える分が 0.6em までなら after を行の右の外へはみ出させ、それより多ければ語句の中でなく after の前で折る。ハイフンの後で折らない語（`--verbose`・`13-1` など）は、ハイフンの後で折らない
 */
export function GrammarInlineCode({ after, before, canBreakBeforeAfter = false, isBold = false, isHighlighted = false, isOnPaper, text }: {
  after?: ReactNode
  before?: ReactNode
  canBreakBeforeAfter?: boolean
  isBold?: boolean
  isHighlighted?: boolean
  isOnPaper: boolean
  text: string
}) {
  const code = isOnPaper
    ? <InkCode className="box-decoration-clone">{text}</InkCode>
    : <code className="box-decoration-clone rounded-[3px] bg-overlay px-1 py-px font-code text-[0.88em] text-fg"><NowrapHyphenText text={text} /></code>
  const weightedCode = isBold ? <strong className="font-bold">{code}</strong> : code
  const markedCode = isHighlighted ? <mark className={PAPER_MARK_CLASS}>{weightedCode}</mark> : weightedCode
  // `was rejected` のような語句が行末で分かれると別々の 2 つのコードに見えるので、inline-block で丸ごと次の行へ送る。
  // whitespace-nowrap にすると行より長い語句が枠の縁で切れるので、max-w-full で行の幅の中で折り返す。
  // inline-block の前後では括弧・句読点の禁則が効かず、「（」が行末に、「）。」が行頭に残るので、前後の約物も同じ箱に入れる
  if (/\s/.test(text)) {
    // 行の幅で頭打ちにすると、句点の前で折ったときに句点 1 字だけの行ができるので、箱を中身の幅にして、句点 1 つ分（0.6em）まで行の外へはみ出させる。
    // wbr は、中身がそれより広く、箱の幅が頭打ちになったときにだけ使われる
    if (canBreakBeforeAfter && after) return <span className="inline-block w-max max-w-[calc(100%_+_0.6em)]">{before}{markedCode}<wbr />{after}</span>
    return <span className="inline-block max-w-full">{before}{markedCode}{after}</span>
  }
  // `community-maintained` のような 1 語も、ハイフンの後で折り返すと 2 つのコードに見えるので折り返さない。
  // Chrome は whitespace-nowrap の中の wbr でも行を分け、行末で句点だけが次の行へ送られるので、1 語のコードには wbr を入れない
  return <span className="whitespace-nowrap">{before}{markedCode}{after}</span>
}
