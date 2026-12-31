import type { CreateEventRequest } from "@repo/api-schema"

export type EventInput = CreateEventRequest["events"][number]

const FLUSH_THRESHOLD = 10

const FLUSH_INTERVAL_MS = 5000

const EVENTS_ENDPOINT = "/api/events"

let pendingEvents: EventInput[] = []
let flushTimer: ReturnType<typeof setTimeout> | null = null

/**
 * 送信待ちの分析イベントをまとめて /api/events へ送り、送信待ちとタイマーを空にする。送信待ちが空なら何もしない。
 * sendBeacon で送れなければ keepalive の fetch で送り、失敗は無視する
 */
const flushEvents = (): void => {
  if (pendingEvents.length === 0) return

  const payload = JSON.stringify({ events: pendingEvents })
  pendingEvents = []
  if (flushTimer !== null) {
    clearTimeout(flushTimer)
    flushTimer = null
  }

  const blob = new Blob([payload], { type: "application/json" })
  // ページを離れるときは通常の fetch だと途中で止められることがあるので、sendBeacon で送る
  if (navigator.sendBeacon?.(EVENTS_ENDPOINT, blob)) return

  void fetch(EVENTS_ENDPOINT, {
    body: payload,
    headers: { "Content-Type": "application/json" },
    keepalive: true,
    method: "POST",
  }).catch(() => {
    // 分析のイベントを送れなくても、ユーザーの操作には影響させない
  })
}

/**
 * 分析イベントに今の時刻（occurredAt）を付けて送信待ちに積む。FLUSH_THRESHOLD 件たまるとすぐ送り、
 * そうでなければ FLUSH_INTERVAL_MS 後に送るタイマーを（まだ無ければ）掛ける
 */
export const trackEvent = (event: Omit<EventInput, "occurredAt">): void => {
  pendingEvents.push({ ...event, occurredAt: new Date().toISOString() })

  if (pendingEvents.length >= FLUSH_THRESHOLD) {
    flushEvents()
    return
  }
  flushTimer ??= setTimeout(flushEvents, FLUSH_INTERVAL_MS)
}

/**
 * タブが hidden になったときとページを離れるとき（pagehide）に、送信待ちの分析イベントを送るよう購読し、購読を解く関数を返す
 */
export const setupEventFlushOnHide = (): (() => void) => {
  /**
   * タブが hidden になったときだけ、送信待ちの分析イベントを送る
   */
  const flushWhenHidden = (): void => {
    if (document.visibilityState === "hidden") flushEvents()
  }
  document.addEventListener("visibilitychange", flushWhenHidden)
  // 古い Safari はページを離れるときに visibilitychange を出さないので、pagehide でも送る。
  // 送信待ちが空なら flushEvents は何もしないので、二重には送らない
  window.addEventListener("pagehide", flushEvents)
  return () => {
    document.removeEventListener("visibilitychange", flushWhenHidden)
    window.removeEventListener("pagehide", flushEvents)
  }
}
