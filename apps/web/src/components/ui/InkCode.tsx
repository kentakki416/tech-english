import { NowrapHyphenText } from "./NowrapHyphenText"

/**
 * 紙の上に出すインラインコードを、生成りの地・墨色の文字で描く。折り返した各行にも地と余白を付け、斜体の行の中でも立てる。
 * ハイフンの後で折らない語（`--verbose`・`13-1` など）は、ハイフンの後で行を分けない
 */
export function InkCode({ children }: { children: string }) {
  return (
    // 地は行の高さに依らず書体の寸法で描くので、周りと同じ行の高さの比のままだと行を 1px ほど高くする。行の高さを 1 にして、行の中に収める
    <code className="box-decoration-clone rounded-[3px] bg-paper-edge/60 px-1 py-px font-code text-[0.88em] leading-none text-ink not-italic">
      <NowrapHyphenText text={children} />
    </code>
  )
}
