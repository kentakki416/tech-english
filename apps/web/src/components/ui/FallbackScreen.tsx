import type { ReactNode } from "react"

import { LOAD_ERROR_TITLE } from "@/libs/page-title"

import { Panel } from "./Panel"
import { RetryButton } from "./RetryButton"

/**
 * エラー・見つからないときの画面。画面の真ん中のパネルに、状態コード（あれば）・見出し・説明・エラー ID（あれば）と、children の操作を出す
 */
export function FallbackScreen({ children, description, digest, statusCode, title }: {
  children: ReactNode
  description: string
  /**
   * Next.js がサーバーのエラーに付ける ID
   */
  digest?: string
  statusCode?: string
  title: string
}) {
  return (
    /**
     * 640px 未満のナビの内側では、上のバーと下のタブ（`--nav-bar-h` の 2 つ分）を高さから引き、スクロールを出さずに真ん中に置く。
     * ログインしていないときの枠では張り付かないヘッダー（`--guest-header-h`）の分を、どちらの枠でも法務のフッター（`--legal-footer-h`）の分を引く。
     * 枠の外ではどれも無いので画面の高さになる
     */
    <main className="grid min-h-[calc(100dvh-var(--nav-bar-h,0px)*2-var(--guest-header-h,0px)-var(--legal-footer-h,0px))] place-items-center px-4 py-10 sm:min-h-[calc(100dvh-var(--guest-header-h,0px)-var(--legal-footer-h,0px))]">
      <Panel className="w-full max-w-md">
        <div className="flex flex-col items-center gap-3 py-2 text-center sm:px-4 sm:py-5">
          {statusCode && <p className="font-display text-5xl font-extrabold tracking-tight text-fg-muted">{statusCode}</p>}
          <h1 className="text-xl font-bold text-fg">{title}</h1>
          <p className="text-sm leading-relaxed text-balance text-fg-muted [word-break:auto-phrase]">{description}</p>
          {digest && <p className="font-code text-xs text-fg-faint">エラーID: {digest}</p>}
          <div className="mt-3 flex flex-wrap justify-center gap-3">{children}</div>
        </div>
      </Panel>
    </main>
  )
}

/**
 * 読み込みに失敗したときの画面。決まった見出しと説明・エラー ID と「もう一度読み込む」ボタン（押すと onRetry を呼ぶ）を出し、タブの題名も見出しと同じにする
 */
export function LoadErrorScreen({ children, digest, onRetry }: {
  children?: ReactNode
  digest?: string
  /**
   * Next.js の error の props の unstable_retry を渡す。reset は描き直すだけで Server Component の取得をやり直さないので、
   * api が戻ってもエラーのままになる
   */
  onRetry: () => void
}) {
  return (
    <FallbackScreen
      description="通信がうまくいかなかったか、サーバーで問題が起きています。少し待ってから、もう一度読み込んでください。"
      digest={digest}
      title={LOAD_ERROR_TITLE}
    >
      {/**
        * エラーの画面は metadata を出せず、題名が固定のページ（ホームなど）ではタブの題名がページの名前のまま残るので、見出しと同じにする。
        * React が head に移し、この画面が消えると外す
        */}
      <title>{LOAD_ERROR_TITLE}</title>
      <RetryButton onRetry={onRetry} />
      {children}
    </FallbackScreen>
  )
}
