import Link from "next/link"

/**
 * ロゴ。学習した日を表す「灯ったマス」をブランドの印にする。
 * isTextHiddenBelowLg で文字を隠しても、読み上げには残す（リンクの名前が無くならないように）
 */
export function Wordmark({ href = "/", isTextHiddenBelowLg = false }: { href?: string, isTextHiddenBelowLg?: boolean }) {
  return (
    <Link
      className="group inline-flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      href={href}
    >
      <span
        aria-hidden
        className="size-3 rounded-[3px] bg-primary shadow-glow-primary-sm transition-shadow group-hover:shadow-glow-primary-md"
      />
      <span className={`font-code text-[15px] font-medium tracking-tight text-fg ${isTextHiddenBelowLg ? "sr-only lg:not-sr-only" : ""}`}>tech-english</span>
    </Link>
  )
}
