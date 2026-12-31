/**
 * 紙の上に出すインラインコードを、生成りの地・墨色の文字で描く
 */
export function InkCode({ children, className = "" }: { children: string, className?: string }) {
  return <code className={`rounded-[3px] bg-paper-edge/60 px-1 py-px font-code text-[0.88em] text-ink ${className}`}>{children}</code>
}

/**
 * 教材の文の中のコードを描く。isOnPaper なら紙の上の墨色、そうでなければ暗い地のコードにする。コードは行に入らなければ丸ごと次の行へ送り、
 * 空白を含む語句が 1 行より長いときだけ語の間で折り返す（折り返した各行にも地の色と余白を付ける）
 */
export function GrammarInlineCode({ isOnPaper, text }: { isOnPaper: boolean, text: string }) {
  const code = isOnPaper
    ? <InkCode className="box-decoration-clone">{text}</InkCode>
    : <code className="box-decoration-clone rounded-[3px] bg-overlay px-1 py-px font-code text-[0.88em] text-fg">{text}</code>
  // `was rejected` のような語句が行末で分かれると別々の 2 つのコードに見えるので、inline-block で丸ごと次の行へ送る。
  // whitespace-nowrap にすると行より長い語句が枠の縁で切れるので、max-w-full で行の幅の中で折り返す
  if (/\s/.test(text)) return <span className="inline-block max-w-full">{code}</span>
  // `community-maintained` のような 1 語も、ハイフンの後で折り返すと 2 つのコードに見えるので折り返さない
  return <span className="whitespace-nowrap">{code}</span>
}
