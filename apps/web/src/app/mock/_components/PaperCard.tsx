import { Fragment } from "react"

import type { MockVocabularyCard } from "@/libs/mock-data"

import { type MockPronunciation, SentenceSoundButton, WordSoundButton } from "./PronunciationButtons"

/**
 * インラインコード（改行を含まない、対になったバッククォート）
 */
const INLINE_CODE_PATTERN = /(`[^`\n]+`)/

/**
 * バッククォートのインラインコードを、紙の上のコードの見た目で描く
 */
function InkText({ text }: { text: string }) {
  return (
    <>
      {text.split(INLINE_CODE_PATTERN).map((part, index) =>
        index % 2 === 1 ? (
          <code key={index} className="rounded-[3px] bg-paper-edge/60 px-1 py-px font-code text-[0.84em] text-ink">
            {part.slice(1, -1)}
          </code>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  )
}

/**
 * 本文の 1 文。単語に蛍光ペンのような線を引く。1 文を再生している間は線をゆっくり光らせる（行数で切るところは isGlowInset で内側に）
 */
export function SentenceText({
  className = "",
  isGlowInset = false,
  isPlaying = false,
  sentence,
}: {
  className?: string
  isGlowInset?: boolean
  isPlaying?: boolean
  sentence: NonNullable<MockVocabularyCard["sentence"]>
}) {
  return (
    <p className={`font-reading leading-relaxed ${className}`}>
      <InkText text={sentence.text.slice(0, sentence.highlightStart)} />
      <mark
        className={`rounded-[2px] bg-transparent bg-[linear-gradient(transparent_12%,var(--color-marker)_12%,var(--color-marker)_92%,transparent_92%)] px-0.5 text-ink ${
          isPlaying ? (isGlowInset ? "motion-safe:animate-highlight-glow-inset" : "motion-safe:animate-highlight-glow") : ""
        }`}
      >
        <InkText text={sentence.text.slice(sentence.highlightStart, sentence.highlightEnd)} />
      </mark>
      <InkText text={sentence.text.slice(sentence.highlightEnd)} />
    </p>
  )
}

/**
 * 単語帳のリングを通す穴（パンチで開けた穴から、後ろの暗い画面が見える）
 */
function PunchHole() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute top-4 left-4 grid size-6 place-items-center rounded-full bg-paper-deep shadow-[inset_0_1px_1px_rgb(255_255_255/0.6),0_0_0_1px_rgb(120_90_40/0.12)] sm:top-5 sm:left-5"
    >
      <span className="block size-3.5 rounded-full bg-canvas shadow-[inset_0_2px_3px_rgb(0_0_0/0.8)]" />
    </span>
  )
}

/**
 * 紙の 1 枚（表と裏で共通の地）。読書灯が上から当たっているように、上ほど明るくする。
 * position（relative / absolute）は呼び出し側が className で決める
 */
export function PaperSheet({ children, className = "", tone = "front" }: { children: React.ReactNode, className?: string, tone?: "back" | "front" }) {
  return (
    <div
      className={`overflow-hidden rounded-xl text-ink shadow-[0_18px_40px_-12px_rgb(0_0_0/0.7),0_2px_0_rgb(0_0_0/0.25)] ${
        tone === "front"
          ? "bg-[linear-gradient(180deg,#f7eedc_0%,var(--color-paper)_45%,var(--color-paper-deep)_100%)]"
          : "bg-[linear-gradient(180deg,#f1e6d0_0%,var(--color-paper-deep)_100%)]"
      } ${className}`}
    >
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-xl shadow-[inset_0_0_0_1px_rgb(255_255_255/0.35),inset_0_-24px_40px_-24px_rgb(120_90_40/0.25)]" />
      <PunchHole />
      {children}
    </div>
  )
}

/**
 * 語句と、見出し語が違うときの見出し語・品詞を表示する。発音のボタンは語句のすぐ右に置く（size が lg なら左にボタンと同じ幅の空きを置いて、語句を中央に保つ）
 */
function WordHeading({ card, pronunciation, size }: { card: MockVocabularyCard, pronunciation?: MockPronunciation, size: "lg" | "sm" }) {
  return (
    <div className={size === "lg" ? "text-center" : "flex flex-wrap items-center gap-x-2"}>
      <p className={`font-reading text-ink ${size === "lg" ? "text-[30px] leading-tight font-semibold sm:text-[34px]" : "flex items-center gap-1 text-[17px] font-semibold"}`}>
        {size === "lg" ? (
          <span className="flex items-center justify-center gap-2">
            {pronunciation && <span aria-hidden className="w-9 shrink-0" />}
            <span className="min-w-0 [overflow-wrap:anywhere]">{card.surface}</span>
            {pronunciation && <WordSoundButton lemma={card.lemma} pronunciation={pronunciation} size="lg" />}
          </span>
        ) : (
          <>
            {card.surface}
            {pronunciation && <WordSoundButton lemma={card.lemma} pronunciation={pronunciation} size="sm" />}
          </>
        )}
      </p>
      <p className={`flex items-center gap-2 text-ink-muted ${size === "lg" ? "mt-2 justify-center text-sm" : "text-xs"}`}>
        {card.lemma !== card.surface.toLowerCase() && <span className="font-reading">{card.lemma}</span>}
        {card.partOfSpeech && (
          <span className="rounded-full border border-ink-faint/60 px-2 py-px text-[11px] text-ink-muted">{card.partOfSpeech}</span>
        )}
      </p>
    </div>
  )
}

/**
 * 単語帳のカードの表。新しい単語の印、語句（発音のボタン付き）、単語を含む本文の 1 文（聞くボタン付き）、出てきた問題の題を表示する
 */
export function PaperCardFront({ card, pronunciation }: { card: MockVocabularyCard, pronunciation?: MockPronunciation }) {
  return (
    <div className="flex h-full flex-col px-6 pt-12 pb-5 sm:px-10 sm:pt-12">
      {card.stage === null && (
        <span className="absolute top-4 right-4 rotate-2 rounded border border-ink-primary/50 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-ink-primary sm:top-5 sm:right-5">
          新しい単語
        </span>
      )}
      <div className="flex flex-1 flex-col justify-center gap-6">
        <WordHeading card={card} pronunciation={pronunciation} size="lg" />
        {card.sentence && (
          <div className="space-y-2">
            <SentenceText
              className="text-center text-[15px] text-ink-muted sm:text-base"
              isPlaying={pronunciation?.playing === "sentence"}
              sentence={card.sentence}
            />
            {pronunciation && <SentenceSoundButton align="center" pronunciation={pronunciation} />}
          </div>
        )}
      </div>
      <p className="mt-4 truncate text-center font-reading text-xs text-ink-faint italic">— {card.passageTitle} より</p>
    </div>
  )
}

/**
 * 単語帳のカードの裏。語句（発音のボタン付き）、本文の 1 文、日本語の意味（辞書の意味は「 / 」で分けた行ごと）と補足、意味の出どころを表示する
 */
export function PaperCardBack({ card, pronunciation }: { card: MockVocabularyCard, pronunciation?: MockPronunciation }) {
  const senses = card.meaningSource === "dictionary" ? card.meaningJa.split(" / ") : [card.meaningJa]
  return (
    <div className="flex h-full flex-col px-6 pt-12 pb-5 sm:px-10 sm:pt-12">
      <WordHeading card={card} pronunciation={pronunciation} size="sm" />
      {card.sentence && (
        <SentenceText
          isGlowInset
          className="mt-1.5 line-clamp-2 text-[13px] text-ink-faint"
          isPlaying={pronunciation?.playing === "sentence"}
          sentence={card.sentence}
        />
      )}
      {card.sentence && pronunciation?.hasSentence && <div className="mt-1 -ml-2.5"><SentenceSoundButton align="start" pronunciation={pronunciation} /></div>}
      <div className="my-4 border-t border-dashed border-ink-faint/50" />
      <div className="flex-1">
        <div aria-live="polite" className="space-y-1">
          {senses.map(sense => (
            <p key={sense} className="text-[19px] leading-snug font-semibold text-ink [word-break:auto-phrase] sm:text-[22px]">{sense}</p>
          ))}
        </div>
        {card.noteJa && <p className="mt-3 border-l-2 border-ink-primary/40 pl-3 text-[13px] leading-relaxed text-ink-muted">{card.noteJa}</p>}
      </div>
      <p className="mt-4 flex items-center gap-1.5 text-[11px] text-ink-muted">
        <span className={`size-1.5 rounded-full ${card.meaningSource === "glossary" ? "bg-primary" : "bg-ink-faint"}`} />
        {card.meaningSource === "glossary" ? "この文での意味" : "英和辞書（一般的な意味）"}
      </p>
    </div>
  )
}

/**
 * 束の後ろの 2 枚。手前のカードと合わせて 3 枚に見えるよう、1 枚ごとに下へずらし、横にも少しずらして傾ける。
 * 奥ほど紙を濃くし、上の縁に明るい線を入れて、重なりの境目を見せる
 */
const STACK_LAYERS = [
  { className: "bg-[linear-gradient(180deg,#e7dbc3,#dccfb4)]", transform: "translate(-7px, 22px) rotate(-2.2deg)" },
  { className: "bg-[linear-gradient(180deg,#efe4ce,#e4d7bd)]", transform: "translate(5px, 11px) rotate(1.4deg)" },
]

/**
 * カードの束の、手前のカードの後ろに重ねる紙（最大 2 枚）を表示する。残りの枚数に合わせて出す枚数を減らす（残り 1 枚なら 1 枚、0 枚なら出さない）
 */
export function CardStackBehind({ count }: { count: number }) {
  const layers = STACK_LAYERS.slice(STACK_LAYERS.length - Math.min(count, STACK_LAYERS.length))
  return (
    <>
      {layers.map(layer => (
        <span
          key={layer.transform}
          aria-hidden
          className={`absolute inset-0 rounded-xl shadow-[inset_0_1px_0_rgb(255_255_255/0.45),0_14px_28px_-14px_rgb(0_0_0/0.85),0_2px_0_rgb(0_0_0/0.25)] ${layer.className}`}
          style={{ transform: layer.transform }}
        />
      ))}
    </>
  )
}
