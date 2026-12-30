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
  // Strict Mode では useEffect が 2 回動くので、ref で同じイベントを 2 回送らないようにする
  const sentEventKeyRef = useRef<string | null>(null)

  // Server Component で送ると、先読み（prefetch）で描いただけでも記録されることがあるので、表示した後にブラウザで送る
  useEffect(() => {
    if (sentEventKeyRef.current === eventKey) return
    sentEventKeyRef.current = eventKey
    trackEvent(JSON.parse(eventKey) as Omit<EventInput, "occurredAt">)
  }, [eventKey])

  return null
}
