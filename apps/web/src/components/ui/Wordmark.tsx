import Link from "next/link"

import { FOCUS_RING_CLASS } from "./focus-ring-class-name"

/**
 * ロゴ（灯ったマスの印と「tech-english」の文字）を、href（既定は /）へのリンクで描く。
 * isTextHiddenInIconNav なら、サイドバーがアイコンだけのとき（1024px 未満と、ナビを畳むページ）に文字を見た目から隠す。
 * isTextHiddenWhenNarrow なら、360px より狭いときに文字を見た目から隠す（どちらも読み上げには残す）
 */
export function Wordmark({
  href = "/",
  isTextHiddenInIconNav = false,
  isTextHiddenWhenNarrow = false,
}: {
  href?: string
  isTextHiddenInIconNav?: boolean
  isTextHiddenWhenNarrow?: boolean
}) {
  return (
    <Link
      /**
       * 見た目は小さい（文字があると高さ 23px、文字を隠すと 12px 四方）ので、透明な広がり（before）で押せる範囲を 44px 以上にする
       */
      className={`group relative inline-flex items-center gap-2 rounded-md ${FOCUS_RING_CLASS} before:absolute ${
        isTextHiddenInIconNav ? "before:-inset-4 nav-wide:before:inset-x-0 nav-wide:before:-inset-y-3" : "before:inset-x-0 before:-inset-y-3"
      } ${isTextHiddenWhenNarrow ? "max-[360px]:before:-inset-4" : ""}`}
      href={href}
    >
      {/**
        * 学習した日を表す「灯ったマス」をブランドの印にする
        */}
      <span
        aria-hidden
        className="size-3 rounded-[3px] bg-primary shadow-glow-primary-sm transition-shadow group-hover:shadow-glow-primary-md"
      />
      {/**
        * 文字を隠しても読み上げには残し、リンクの名前を無くさない
        */}
      <span className={`font-code text-[15px] font-medium tracking-tight text-fg ${isTextHiddenInIconNav ? "sr-only nav-wide:not-sr-only" : ""} ${isTextHiddenWhenNarrow ? "max-[360px]:sr-only" : ""}`}>tech-english</span>
    </Link>
  )
}
