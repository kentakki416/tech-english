"use client"

import { type ReactNode, useEffect, useRef, useState } from "react"

import { formatClockTime } from "@/libs/format"
import { LOAD_ERROR_TITLE } from "@/libs/page-title"

import { countConsecutiveLoadFailures, readLastLoadRetry, rememberLoadRetry } from "./load-retry-memory"
import { Panel } from "./Panel"
import { RetryButton } from "./RetryButton"

/**
 * エラー・見つからないときの画面。画面の真ん中のパネルに、状態コード（あれば）・見出し・説明・知らせ（あれば）・エラー ID（あれば）と、children の操作を出す
 */
export function FallbackScreen({ children, description, digest, notice, statusCode, title }: {
  children: ReactNode
  description: string
  /**
   * Next.js がサーバーのエラーに付ける ID
   */
  digest?: string
  notice?: ReactNode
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
          <h1 className="text-xl font-bold text-fg [word-break:auto-phrase]">{title}</h1>
          <p className="text-sm leading-relaxed text-balance text-fg-muted [word-break:auto-phrase]">{description}</p>
          {notice}
          {digest && <p className="font-code text-xs text-fg-faint">エラーID: {digest}</p>}
          <div className="mt-3 flex flex-wrap justify-center gap-3">{children}</div>
        </div>
      </Panel>
    </main>
  )
}

/**
 * 取り直しにまた失敗したことの知らせの中身。count は続けて読み込めなかった回数、time はそれが分かった時刻
 */
type RepeatedLoadFailure = {
  count: number
  time: string
}

/**
 * 今のページの URL のパスとクエリを返す
 */
const readCurrentPath = (): string => `${location.pathname}${location.search}`

/**
 * 読み込みに失敗したときの画面。決まった見出しと説明・エラー ID と「もう一度読み込む」ボタン（押すと onRetry を呼ぶ）を出し、タブの題名も見出しと同じにする。
 * 「もう一度読み込む」を押してまた失敗したときは、説明を待つように促す文に替え、続けて読み込めなかった回数と時刻を status で知らせて、
 * 「もう一度読み込む」にフォーカスを戻す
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
  const retryButtonRef = useRef<HTMLButtonElement>(null)
  const [repeatedFailure, setRepeatedFailure] = useState<RepeatedLoadFailure | null>(null)

  useEffect(() => {
    const failureCount = countConsecutiveLoadFailures(readLastLoadRetry(), readCurrentPath(), Date.now())
    if (failureCount < 2) return
    /**
     * status の領域を空のまま描いた後に文を入れる。最初から文が入っていると読み上げられない
     */
    const frame = requestAnimationFrame(() => {
      setRepeatedFailure({ count: failureCount, time: formatClockTime(new Date()) })
      retryButtonRef.current?.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  /**
   * 今の URL と、続けて読み込めなかった回数を覚えてから、onRetry で取り直す
   */
  const retry = () => {
    rememberLoadRetry({ failureCount: repeatedFailure?.count ?? 1, path: readCurrentPath(), retriedAt: Date.now() })
    onRetry()
  }

  return (
    <FallbackScreen
      description={repeatedFailure === null
        ? "通信がうまくいかなかったか、サーバーで問題が起きています。少し待ってから、もう一度読み込んでください。"
        : "サーバーが混み合っているか、止まっているかもしれません。数分おいてから、もう一度読み込んでください。"}
      digest={digest}
      notice={(
        /**
         * 空の間は上の gap を打ち消し、最初に失敗したときの画面の間を変えない。display: none にすると status の領域が読み上げから消え、文を入れても読まれない
         */
        <div className="w-full empty:-mt-3" role="status">
          {repeatedFailure !== null && (
            <p className="load-retry-failure flex items-center justify-center gap-2 rounded-control border border-wrong/50 bg-wrong-wash px-3 py-2 text-sm">
              {/**
                * 色だけで伝えないよう、✕ と文でも伝える
                */}
              <svg aria-hidden className="size-4 shrink-0 text-wrong" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.4" viewBox="0 0 16 16">
                <path d="m4 4 8 8M12 4l-8 8" />
              </svg>
              <span>
                <span className="font-semibold text-fg">{repeatedFailure.count} 回続けて読み込めませんでした</span>
                <span className="text-fg-muted">（{repeatedFailure.time}）</span>
              </span>
            </p>
          )}
        </div>
      )}
      title={LOAD_ERROR_TITLE}
    >
      {/**
        * エラーの画面は metadata を出せず、題名が固定のページ（ホームなど）ではタブの題名がページの名前のまま残るので、見出しと同じにする。
        * React が head に移し、この画面が消えると外す
        */}
      <title>{LOAD_ERROR_TITLE}</title>
      <RetryButton ref={retryButtonRef} onRetry={retry} />
      {children}
    </FallbackScreen>
  )
}
