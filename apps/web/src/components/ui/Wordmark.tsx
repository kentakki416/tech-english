import Link from "next/link"

/**
 * ロゴ。学習した日を表す「灯ったマス」をブランドの印にする。
 * isTextHiddenBelowLg で文字を隠しても、読み上げには残す（リンクの名前が無くならないように）。
 * 見た目は小さい（文字があると高さ 23px、文字を隠すと 12px 四方）ので、透明な広がり（before）で押せる範囲を 44px 以上にする
 */
export function Wordmark({ href = "/", isTextHiddenBelowLg = false }: { href?: string, isTextHiddenBelowLg?: boolean }) {
  return (
    <Link
      className={`group relative inline-flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus before:absolute ${
        isTextHiddenBelowLg ? "before:-inset-4 lg:before:inset-x-0 lg:before:-inset-y-3" : "before:inset-x-0 before:-inset-y-3"
      }`}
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
