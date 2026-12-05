import Link from "next/link"

/**
 * ロゴ。学習した日を表す「灯ったマス」をブランドの印にする。
 * isTextHiddenInIconNav は、サイドバーがアイコンだけのとき（1024px 未満と、ナビを畳むページ）に文字を隠す。隠しても読み上げには残す（リンクの名前が無くならないように）。
 * 見た目は小さい（文字があると高さ 23px、文字を隠すと 12px 四方）ので、透明な広がり（before）で押せる範囲を 44px 以上にする
 */
export function Wordmark({ href = "/", isTextHiddenInIconNav = false }: { href?: string, isTextHiddenInIconNav?: boolean }) {
  return (
    <Link
      className={`group relative inline-flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus before:absolute ${
        isTextHiddenInIconNav ? "before:-inset-4 nav-wide:before:inset-x-0 nav-wide:before:-inset-y-3" : "before:inset-x-0 before:-inset-y-3"
      }`}
      href={href}
    >
      <span
        aria-hidden
        className="size-3 rounded-[3px] bg-primary shadow-glow-primary-sm transition-shadow group-hover:shadow-glow-primary-md"
      />
      <span className={`font-code text-[15px] font-medium tracking-tight text-fg ${isTextHiddenInIconNav ? "sr-only nav-wide:not-sr-only" : ""}`}>tech-english</span>
    </Link>
  )
}
