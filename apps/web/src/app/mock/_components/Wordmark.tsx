import Link from "next/link"

/**
 * ロゴ（灯ったマスと tech-english の文字）を、href へのリンクとして表示する
 */
export function Wordmark({ href = "/mock/home" }: { href?: string }) {
  return (
    <Link
      className="group inline-flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
      href={href}
    >
      {/* 学習した日を表す「灯ったマス」を、ブランドの印にする */}
      <span
        aria-hidden
        className="size-3 rounded-[3px] bg-primary shadow-glow-primary-sm transition-shadow group-hover:shadow-glow-primary-md"
      />
      <span className="font-code text-[15px] font-medium tracking-tight text-fg">tech-english</span>
    </Link>
  )
}
