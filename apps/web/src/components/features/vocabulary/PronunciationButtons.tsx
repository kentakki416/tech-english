"use client"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"

import type { PronunciationTarget } from "./use-pronunciation"

/**
 * カードに渡す発音の操作。鳴らせるか（音声があるか）はカードの pronunciation から決める
 */
export type PronunciationControls = {
  onToggle: (target: PronunciationTarget) => void
  playing: PronunciationTarget | null
}

/**
 * マウスで押したボタンにフォーカスを残さず、次の Space でカードをめくれるようにする（mousedown の既定の動きを止める）。
 * Tab で移ったときはボタンの操作のまま
 */
const preventMouseFocus = (event: React.MouseEvent) => event.preventDefault()

/**
 * スピーカーと音の波。再生中は波を内側から順に明滅させる（視差効果を減らす設定では色だけ）
 */
function SpeakerIcon({ className, isPlaying }: { className: string, isPlaying: boolean }) {
  return (
    <svg aria-hidden className={className} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" viewBox="0 0 24 24">
      <path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" fillOpacity={0.15} />
      <path className={isPlaying ? "motion-safe:animate-sound-wave" : ""} d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path className={isPlaying ? "motion-safe:animate-sound-wave motion-safe:[animation-delay:200ms]" : ""} d="M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  )
}

/**
 * 単語の発音を聞くボタン（スピーカーのアイコン）を出し、押すと単語の発音を鳴らす・止める（controls.onToggle）。音声が準備中（isReady が false）なら押せない
 */
export function WordSoundButton({
  controls,
  isReady,
  lemma,
  size,
}: {
  controls: PronunciationControls
  isReady: boolean
  lemma: string
  size: "lg" | "sm"
}) {
  const isPlaying = controls.playing === "word"
  return (
    <button
      aria-label={isReady ? `${lemma} の発音を聞く` : `${lemma} の発音は準備中です`}
      aria-pressed={isPlaying}
      // 準備中のボタンは押せないので押せる範囲を広げない。広げると、その範囲を押してもカードがめくれなくなる
      className={`inline-grid shrink-0 place-items-center rounded-full align-middle transition-colors ${FOCUS_RING_CLASS} ${isReady ? TAP_TARGET_CLASS : ""} ${
        size === "lg" ? "size-9 max-sm:short-window:size-7" : "size-7"
      } ${
        isPlaying
          ? "bg-primary/20 text-ink-primary inset-ring inset-ring-ink-primary/35"
          : isReady
            ? "text-ink-muted hover:bg-paper-edge/60 hover:text-ink"
            : "cursor-not-allowed text-ink-faint/60"
      }`}
      disabled={!isReady}
      onClick={(event) => {
        /**
         * カードのクリック（めくる）と重ならないよう、クリックの伝播を止める
         */
        event.stopPropagation()
        controls.onToggle("word")
      }}
      onMouseDown={preventMouseFocus}
      title={isReady ? "発音を聞く" : "発音を準備中です"}
      type="button"
    >
      <SpeakerIcon className={size === "lg" ? "size-5 max-sm:short-window:size-4" : "size-4"} isPlaying={isPlaying} />
    </button>
  )
}

/**
 * 「この文を聞く」のボタンを出し、押すと例文の発音を鳴らす・止める（controls.onToggle）。再生中は三角の代わりにスピーカーのアイコンを出す。
 * align が center（表）なら中央、start（裏）なら左寄せで三角を 1 文の頭にそろえる
 */
export function SentenceSoundButton({ align, controls }: { align: "center" | "start", controls: PronunciationControls }) {
  const isPlaying = controls.playing === "sentence"
  return (
    <div className={align === "center" ? "flex justify-center" : "-ml-2.5 flex"}>
      <button
        aria-pressed={isPlaying}
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] transition-colors ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS} ${
          isPlaying ? "bg-primary/20 text-ink-primary" : "text-ink-muted hover:bg-paper-edge/60 hover:text-ink"
        }`}
        onClick={(event) => {
          event.stopPropagation()
          controls.onToggle("sentence")
        }}
        onMouseDown={preventMouseFocus}
        type="button"
      >
        {isPlaying ? (
          <SpeakerIcon isPlaying className="size-3.5" />
        ) : (
          <svg aria-hidden className="size-3" fill="currentColor" viewBox="0 0 12 12">
            <path d="M3 1.8v8.4L10 6 3 1.8Z" />
          </svg>
        )}
        {/**
          * 文字は再生中も「この文を聞く」のまま（見えている文字と読み上げの名前をそろえる）
          */}
        この文を聞く
      </button>
    </div>
  )
}
