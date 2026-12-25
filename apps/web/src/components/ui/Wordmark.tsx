import Link from "next/link"

import { FOCUS_RING_CLASS } from "./focus-ring-class-name"

/**
 * 文字を隠す条件に合わせて、リンクの押せる範囲（before）のクラスと、文字のクラスを返す
 */
const selectWordmarkClassNames = ({
  isTextHidden,
  isTextHiddenInIconNav,
}: {
  isTextHidden: boolean
  isTextHiddenInIconNav: boolean
}): { hitArea: string, text: string } => {
  if (isTextHidden) return { hitArea: "before:-inset-4", text: "sr-only" }
  if (isTextHiddenInIconNav) {
    return { hitArea: "before:-inset-4 nav-wide:before:inset-x-0 nav-wide:before:-inset-y-3", text: "sr-only nav-wide:not-sr-only" }
  }
  return { hitArea: "before:inset-x-0 before:-inset-y-3", text: "" }
}

/**
 * ロゴ（灯ったマスの印と「tech-english」の文字）を、href（既定は /）へのリンクで描く。
 * isTextHidden なら、幅に依らず文字を見た目から隠す。
 * isTextHiddenInIconNav なら、サイドバーがアイコンだけのとき（1024px 未満と、ナビを畳むページ）に文字を見た目から隠す（どちらも読み上げには残す）
 */
export function Wordmark({
  href = "/",
  isTextHidden = false,
  isTextHiddenInIconNav = false,
}: {
  href?: string
  isTextHidden?: boolean
  isTextHiddenInIconNav?: boolean
}) {
  const classNames = selectWordmarkClassNames({ isTextHidden, isTextHiddenInIconNav })
  return (
    <Link
      /**
       * 見た目は小さい（文字があると高さ 23px、文字を隠すと 12px 四方）ので、透明な広がり（before）で押せる範囲を 44px 以上にする
       */
      className={`group relative inline-flex items-center gap-2 rounded-md ${FOCUS_RING_CLASS} before:absolute ${classNames.hitArea}`}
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
      <span className={`font-code text-[15px] font-medium tracking-tight text-fg ${classNames.text}`}>tech-english</span>
    </Link>
  )
}
