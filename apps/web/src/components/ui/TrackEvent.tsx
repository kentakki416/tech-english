"use client"

import { useEffect, useRef } from "react"

import { trackEvent, type EventInput } from "@/libs/event-tracker"

type Props = {
  name: EventInput["name"]
  properties?: EventInput["properties"]
}

/**
 * 何も描かず、表示したときに name と properties の分析のイベントを 1 回だけ送る（送信はためてまとめて行う）。
 * name か properties の中身が変わると、もう 1 回送る
 */
export function TrackEvent({ name, properties }: Props) {
  const eventKey = JSON.stringify({ name, properties })
  /**
   * Strict Mode は useEffect を 2 回実行するため、ref でガードしないと 2 件記録される
   */
  const sentEventKeyRef = useRef<string | null>(null)

  /**
   * Server Component の側で送ると、プリフェッチやキャッシュヒットでも記録され、実際には見ていない閲覧が混ざるので、表示した後に端末で送る
   */
  useEffect(() => {
    if (sentEventKeyRef.current === eventKey) return
    sentEventKeyRef.current = eventKey
    trackEvent(JSON.parse(eventKey) as Omit<EventInput, "occurredAt">)
  }, [eventKey])

  return null
}
