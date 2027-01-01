"use client"

import { Fragment, memo, useCallback, useEffect, useId, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"

import type { AttemptBlock, AttemptGlossaryEntry, PassageSegmentResponse } from "@repo/api-schema"

import { buildReadingWordAttributes } from "@/components/features/read-aloud/reading-word-attribute"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { HORIZONTAL_SCROLL_CONTENT_CLASS } from "@/components/ui/horizontal-scroll-content-class-name"
import { HorizontalScrollArea } from "@/components/ui/HorizontalScrollArea"
import { HOVER_REVEALED_TAP_TARGET_CLASS, TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import type { WordLookupRecord } from "@/features/attempt/attempt-progress"
import { listPassageCodeLabels } from "@/features/passage/passage-code-label"
import { defineClassNames } from "@/libs/class-names"
import { splitInlineCode } from "@/libs/inline-code"

import { AllMeaningsToggle } from "./AllMeaningsToggle"
import { splitDictionarySenses } from "./passage-text"
import type { LookupDictionary } from "./use-dictionary-lookup"

export type ReaderFontSize = "lg" | "md" | "sm"

/**
 * 根拠のハイライト。blockIndex のブロックで、セグメントの添字が [segmentStart, segmentEnd) の範囲
 */
export type ReaderHighlight = {
  blockIndex: number
  segmentEnd: number
  segmentStart: number
}

export type ReaderReadAloud = {
  /**
   * 読み上げ中（一時停止中を含む）のブロック。待機中は null
   */
  activeBlockIndex: number | null
  /**
   * false のとき段落の再生ボタンを無効にする（準備中・失敗・取得中）
   */
  isAvailable: boolean
  /**
   * 段落だけを再生している最中のブロック（その段落の再生ボタンを一時停止のアイコンにする）
   */
  playingBlockIndex: number | null
  /**
   * 読み上げ中の単語のハイライト。blockIndex のブロックで、セグメントの添字が [segmentStart, segmentEnd) の範囲
   */
  reading: { blockIndex: number, segmentEnd: number, segmentStart: number } | null
  /**
   * memo したブロックに渡すので、参照が変わらない関数を渡す
   */
  onPlayBlock: (blockIndex: number) => void
}

/**
 * 単語のカードの意味の部分。辞書は結果を待つ間 loading で、届いたら埋める
 */
type WordMeaning =
  | { lemma: string, meaningJa: string, noteJa: string | null, partOfSpeech: string | null, status: "glossary" }
  | { lemma: string, meaningJa: string, shortMeaningJa: string, status: "dictionary" }
  | { status: "failed" }
  | { status: "loading" }
  | { status: "not_found" }

type WordCardState = {
  anchor: { bottom: number, left: number, top: number }
  /**
   * 単語を押すたびに変わる番号
   */
  id: number
  meaning: WordMeaning
  surface: string
}

const FONT_SIZE_CLASS: Record<ReaderFontSize, string> = defineClassNames({
  lg: "text-[20px]",
  md: "text-[17px] sm:text-[18px]",
  sm: "text-[16px]",
})

const CODE_TOKEN_PATTERN = /(\/\/.*$)|("[^"]*")|\b(function|const|let|return|import|from|export)\b|\b([A-Za-z_]\w*)(?=\()/gm

/**
 * カードの高さの見込み。押した単語の下に収まらなければ上に出す
 */
const WORD_CARD_ESTIMATED_HEIGHT = 296

const WORD_CARD_WIDTH = 340

const WORD_CARD_VIEWPORT_MARGIN = 12

/**
 * 読み上げ中の単語の印。単語のカードを開いた単語（data-active）とは別の見た目にする
 */
const READING_WORD_CLASS = defineClassNames("bg-primary/15 shadow-[inset_0_-2px_0_var(--color-primary)]")

/**
 * 押せる単語は hover の色でしか分からず、hover の無いスマートフォンでは、どの語句で「この文での意味」が出るかが分からないので、用語集の語句に点線の下線を引く
 */
const GLOSSARY_WORD_CLASS = defineClassNames("underline decoration-primary/70 decoration-dotted decoration-2 underline-offset-4")

/**
 * コードのブロックを、コメント・文字列・予約語・関数の呼び出しを色分けして表示する
 */
function HighlightedCode({ code }: { code: string }) {
  const nodes: React.ReactNode[] = []
  let cursor = 0
  for (const match of code.matchAll(CODE_TOKEN_PATTERN)) {
    const index = match.index ?? 0
    nodes.push(code.slice(cursor, index))
    const colorClass = match[1]
      ? "text-code-comment italic"
      : match[2]
        ? "text-code-string"
        : match[3]
          ? "text-code-keyword"
          : "text-code-fn"
    nodes.push(<span key={index} className={colorClass}>{match[0]}</span>)
    cursor = index + match[0].length
  }
  nodes.push(code.slice(cursor))
  return <>{nodes}</>
}

/**
 * インラインコードをコードの見た目で表示する。isReading なら読み上げ中の印と読み上げ中の語の属性（READING_WORD_ATTRIBUTE）を付ける
 */
function InlineCode({ children, isReading = false }: { children: string, isReading?: boolean }) {
  return (
    <code
      className={`rounded border border-line px-1 py-px font-code text-[0.82em] text-fg ${isReading ? READING_WORD_CLASS : "bg-surface"}`}
      {...buildReadingWordAttributes(isReading)}
    >
      {children}
    </code>
  )
}

/**
 * 読み上げ中の単語の範囲 [start, end)（セグメントの添字）
 */
type ReadingRange = { end: number, start: number } | null

/**
 * 英文のセグメントを、表示する要素の並びにして返す。押せる単語（can_look_up が false でない単語）だけ押せ（クリックは article で data-word を拾う）、用語集の語句には点線の下線を引く。
 * can_look_up が無い（古い api）ときは押せる単語にする。key は添字を offset からの通し番号にする。
 * 読み上げの印と読み上げ中の語の属性（READING_WORD_ATTRIBUTE）は通しの添字が reading の範囲にある単語とインラインコードに付ける（根拠の <mark> で分けた中でも通しで判定する）
 */
const renderSegments = (segments: PassageSegmentResponse[], offset: number, reading: ReadingRange): React.ReactNode[] =>
  segments.map((segment, index) => {
    const key = offset + index
    const isReading = reading !== null && key >= reading.start && key < reading.end
    if (segment.kind === "code") return <InlineCode key={key} isReading={isReading}>{segment.text}</InlineCode>
    if (segment.kind !== "word") return <Fragment key={key}>{segment.text}</Fragment>
    if (segment.can_look_up === false) {
      return <span key={key} className={isReading ? READING_WORD_CLASS : undefined} {...buildReadingWordAttributes(isReading)}>{segment.text}</span>
    }
    return (
      <span
        key={key}
        className={`cursor-pointer rounded-[3px] transition-colors hover:bg-primary-wash hover:text-primary-bright data-[active=true]:bg-primary/25 data-[active=true]:text-primary-bright ${
          segment.glossary_entry_id === undefined ? "" : GLOSSARY_WORD_CLASS
        } ${isReading ? READING_WORD_CLASS : ""}`}
        data-glossary-entry-id={segment.glossary_entry_id}
        data-word={segment.text}
        {...buildReadingWordAttributes(isReading)}
      >
        {segment.text}
      </span>
    )
  })

/**
 * ブロック 1 つの英文のセグメントを表示し、根拠の範囲 [highlightStart, highlightEnd) があればその範囲を <mark> で包む。読み上げ中の範囲の単語には印を付ける
 */
function SegmentList({
  highlightEnd,
  highlightStart,
  readingEnd,
  readingStart,
  segments,
}: {
  highlightEnd: number | null
  highlightStart: number | null
  readingEnd: number | null
  readingStart: number | null
  segments: PassageSegmentResponse[]
}) {
  const reading: ReadingRange = readingStart !== null && readingEnd !== null ? { end: readingEnd, start: readingStart } : null
  if (highlightStart === null || highlightEnd === null || highlightStart >= highlightEnd) {
    return <>{renderSegments(segments, 0, reading)}</>
  }
  return (
    <>
      {renderSegments(segments.slice(0, highlightStart), 0, reading)}
      <mark className="rounded-sm bg-primary/20 px-0.5 text-fg ring-1 ring-primary/50">
        {renderSegments(segments.slice(highlightStart, highlightEnd), highlightStart, reading)}
      </mark>
      {renderSegments(segments.slice(highlightEnd), highlightEnd, reading)}
    </>
  )
}

/**
 * 和訳の文を、インラインコードの部分だけコードの見た目にして表示する
 */
function TranslationText({ text }: { text: string }) {
  return (
    <>
      {splitInlineCode(text).map((part, index) =>
        part.isCode ? <InlineCode key={index}>{part.text}</InlineCode> : <Fragment key={index}>{part.text}</Fragment>,
      )}
    </>
  )
}

/**
 * 本文のブロック 1 つ（見出し・段落・コード）を、段落番号・「訳」のボタン・段落の読み上げボタンと並べて表示する。isTranslated なら和訳を表示する。
 * 「訳」で onToggleTranslation、読み上げボタンで onPlayBlock を呼び、どちらのボタンも渡されたときだけ出す
 */
function ReaderBlock({
  block,
  blockIndex,
  codeLabel,
  highlightEnd,
  highlightStart,
  isPlayingBlock,
  isReadAloudAvailable,
  isReadingBlock,
  isTranslated,
  readingSegmentEnd,
  readingSegmentStart,
  onPlayBlock,
  onToggleTranslation,
}: {
  block: AttemptBlock
  blockIndex: number
  /**
   * code のブロックの区画の読み上げの名前。code 以外は undefined
   */
  codeLabel: string | undefined
  highlightEnd: number | null
  highlightStart: number | null
  /**
   * この段落だけを再生している最中
   */
  isPlayingBlock: boolean
  isReadAloudAvailable: boolean
  /**
   * 読み上げ中（一時停止中を含む）のブロック
   */
  isReadingBlock: boolean
  isTranslated: boolean
  readingSegmentEnd: number | null
  readingSegmentStart: number | null
  onPlayBlock?: (blockIndex: number) => void
  onToggleTranslation?: (blockIndex: number) => void
}) {
  const isCode = block.type === "code"
  const isHeading = block.type === "heading"
  const translation = isCode ? null : block.translation_ja
  const hasTranslationToggle = translation !== null && onToggleTranslation !== undefined

  return (
    // 段落の頭を送る所（scroll-margin-top）は、本文が送られる箱の上端に重なる上のバー（高さは `--reader-top-bar-h`。既定 56px）の下 40px
    <section
      className="group grid scroll-mt-[calc(var(--reader-top-bar-h,3.5rem)+2.5rem)] grid-cols-[2.75rem_minmax(0,1fr)] sm:grid-cols-[3.5rem_minmax(0,1fr)]"
      id={`block-${blockIndex}`}
    >
      <div className={`flex flex-col items-end gap-1.5 pr-3 font-code text-[12px] leading-none text-fg-faint sm:pr-4 ${isHeading ? "pt-[0.55em]" : "pt-[0.5em]"}`}>
        {isHeading && <span aria-hidden>#</span>}
        {block.paragraph_number !== null && <span aria-label={`第 ${block.paragraph_number} 段落`}>{block.paragraph_number}</span>}
        {hasTranslationToggle && (
          <button
            aria-label={isTranslated ? "英文に戻す" : "この段落を和訳で表示"}
            aria-pressed={isTranslated}
            className={`rounded border px-1 py-0.5 font-ui text-[11px] transition focus-visible:opacity-100 ${FOCUS_RING_CLASS} pointer-coarse:grid pointer-coarse:size-[22px] pointer-coarse:place-items-center pointer-coarse:p-0 ${HOVER_REVEALED_TAP_TARGET_CLASS} ${
              isTranslated
                ? "border-primary/50 bg-primary-wash text-primary opacity-100"
                : "border-line-strong text-fg-muted opacity-0 hover:text-fg group-hover:opacity-100 [@media(hover:none)]:opacity-60"
            }`}
            onClick={(event) => {
              event.stopPropagation()
              onToggleTranslation(blockIndex)
            }}
            type="button"
          >
            訳
          </button>
        )}
        {!isCode && onPlayBlock && (
          <button
            aria-label={isPlayingBlock ? "この段落の読み上げを一時停止" : "この段落を読み上げ"}
            aria-pressed={isPlayingBlock}
            className={`grid size-[22px] place-items-center rounded border transition focus-visible:opacity-100 ${FOCUS_RING_CLASS} disabled:pointer-events-none ${HOVER_REVEALED_TAP_TARGET_CLASS} ${
              hasTranslationToggle ? "pointer-coarse:mt-4" : ""
            } ${
              isReadingBlock
                ? "border-primary/50 bg-primary-wash text-primary opacity-100"
                : "border-line-strong text-fg-muted opacity-0 hover:text-fg group-hover:opacity-100 disabled:group-hover:opacity-40 [@media(hover:none)]:opacity-60"
            }`}
            disabled={!isReadAloudAvailable}
            onClick={(event) => {
              event.stopPropagation()
              onPlayBlock(blockIndex)
            }}
            type="button"
          >
            {isPlayingBlock ? (
              <svg aria-hidden className="size-2.5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
            ) : (
              <svg aria-hidden className="size-2.5 translate-x-px" fill="currentColor" viewBox="0 0 24 24"><path d="M7 5v14l12-7z" /></svg>
            )}
          </button>
        )}
      </div>

      <div className="min-w-0 max-w-[68ch]">
        {isCode ? (
          <HorizontalScrollArea
            className="my-5"
            frameClassName="rounded-lg border border-line bg-surface"
            ground="surface"
            label={codeLabel ?? "コード"}
          >
            <pre className={`p-4 font-code text-[13.5px] leading-[1.7] text-fg ${HORIZONTAL_SCROLL_CONTENT_CLASS}`}>
              <code><HighlightedCode code={block.text} /></code>
            </pre>
          </HorizontalScrollArea>
        ) : isTranslated && translation !== null ? (
          <p
            className={`border-l-2 border-primary/50 pl-4 font-ui text-[0.92em] leading-[1.95] text-fg ${isHeading ? "mt-1 mb-5 font-semibold" : "mb-[1.15em]"}`}
            lang="ja"
          >
            <TranslationText text={translation} />
          </p>
        ) : isHeading ? (
          <h1 className="mb-5 text-[1.55em] font-semibold leading-tight tracking-[-0.01em] text-fg">
            <SegmentList
              highlightEnd={highlightEnd}
              highlightStart={highlightStart}
              readingEnd={readingSegmentEnd}
              readingStart={readingSegmentStart}
              segments={block.segments}
            />
          </h1>
        ) : (
          <p className="mb-[1.15em]" lang="en">
            <SegmentList
              highlightEnd={highlightEnd}
              highlightStart={highlightStart}
              readingEnd={readingSegmentEnd}
              readingStart={readingSegmentStart}
              segments={block.segments}
            />
          </p>
        )}
      </div>
    </section>
  )
}

/**
 * 解答画面はタイマーで毎秒描き直すので memo して、表示が変わったブロックだけを描き直す。
 * 読み上げはブロックごとの値だけを受け取るので、単語が変わっても描き直すのは読み上げ中のブロックだけになる
 */
const MemoizedReaderBlock = memo(ReaderBlock)

/**
 * 押した単語の意味のカード。用語集の語句なら「この文での意味」を、それ以外は英和辞書の意味（調べている間・見つからない・失敗の表示を含む）を、
 * 押した単語の近く（640px 未満は画面の下）に表示する。英和辞書の意味を短くした単語は、「全部の意味」で辞書の全部の語義に切り替えられる。閉じるボタンで onClose を呼ぶ
 */
function WordCard({ card, onClose }: { card: WordCardState, onClose: () => void }) {
  const [isAllShown, setIsAllShown] = useState(false)
  const sensesId = useId()
  // カードはクリック後にだけ描画されるので、ここで window を読んでもサーバー描画とずれない
  const isNarrow = typeof window !== "undefined" && window.innerWidth < 640
  const isAbove = !isNarrow && card.anchor.bottom + WORD_CARD_ESTIMATED_HEIGHT > window.innerHeight

  const top = isAbove ? card.anchor.top - 8 : card.anchor.bottom + 8
  const style: React.CSSProperties | undefined = isNarrow
    ? undefined
    : {
      left: Math.min(Math.max(card.anchor.left, WORD_CARD_VIEWPORT_MARGIN), window.innerWidth - WORD_CARD_WIDTH - WORD_CARD_VIEWPORT_MARGIN),
      top,
      // 上に出すときは、単語の上の余白に収まらなければ上端を画面の上端から WORD_CARD_VIEWPORT_MARGIN の所で止める。カードの高さは描くまで分からないので、CSS の max() で自分の高さ（-100%）と比べる
      transform: isAbove ? `translateY(max(-100%, ${WORD_CARD_VIEWPORT_MARGIN - top}px))` : undefined,
    }

  const { meaning } = card
  const subline = meaning.status === "glossary"
    ? { lemma: meaning.lemma, partOfSpeech: meaning.partOfSpeech }
    : meaning.status === "dictionary"
      ? { lemma: meaning.lemma, partOfSpeech: null }
      : null
  const isLemmaVisible = subline !== null && subline.lemma.toLowerCase() !== card.surface.toLowerCase()
  const isShortened = meaning.status === "dictionary" && meaning.shortMeaningJa !== meaning.meaningJa

  return (
    <div
      data-word-card
      aria-label={`${card.surface} の意味`}
      className={`fixed z-50 w-auto rounded-xl border border-line-strong bg-raised p-4 shadow-[0_18px_50px_rgb(0_0_0/0.45)] sm:w-[340px] ${
        isNarrow ? "inset-x-3 bottom-3" : ""
      }`}
      role="dialog"
      style={style}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-reading text-xl font-semibold text-fg">{card.surface}</p>
          {subline !== null && (isLemmaVisible || subline.partOfSpeech) && (
            <p className="mt-0.5 text-xs text-fg-muted">
              {isLemmaVisible && <span className="mr-2 font-reading italic">{subline.lemma}</span>}
              {subline.partOfSpeech}
            </p>
          )}
        </div>
        <button
          aria-label="閉じる"
          className={`-m-1 rounded p-1 text-fg-faint hover:text-fg ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS}`}
          onClick={onClose}
          type="button"
        >
          <svg aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      <div aria-live="polite">
        {meaning.status === "loading" ? (
          <div className="mt-3.5 space-y-2">
            <span className="sr-only">意味を調べています</span>
            <span aria-hidden className="block h-3 w-4/5 rounded bg-line-strong/70 motion-safe:animate-pulse" />
            <span aria-hidden className="block h-3 w-1/2 rounded bg-line-strong/70 motion-safe:animate-pulse" />
          </div>
        ) : meaning.status === "not_found" ? (
          <p className="mt-3 text-sm text-fg-muted">辞書に見つかりませんでした。</p>
        ) : meaning.status === "failed" ? (
          <p className="mt-3 text-sm text-fg-muted">意味を取得できませんでした。もう一度押してください。</p>
        ) : meaning.status === "dictionary" ? (
          <>
            {isShortened && <p className="mt-3 text-[15px] leading-relaxed text-fg" hidden={isAllShown}>{meaning.shortMeaningJa}</p>}
            {/* 辞書は語義が多い語があるので、カードの高さを抑えて中だけスクロールする */}
            <ol
              className="mt-3 max-h-44 list-decimal space-y-1 overflow-y-auto overscroll-contain pr-1 pl-5 text-[14px] leading-relaxed text-fg marker:text-fg-faint"
              hidden={isShortened && !isAllShown}
              id={sensesId}
            >
              {splitDictionarySenses(meaning.meaningJa).map((sense, index) => <li key={index}>{sense}</li>)}
            </ol>
          </>
        ) : (
          <>
            <p className="mt-3 text-[15px] leading-relaxed text-fg">{meaning.meaningJa}</p>
            {meaning.noteJa && <p className="mt-2 text-[13px] leading-relaxed text-fg-muted">{meaning.noteJa}</p>}
          </>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className={`flex items-center gap-1.5 text-[11px] ${meaning.status === "glossary" ? "text-primary" : "text-fg-faint"}`}>
          <span aria-hidden className={`size-1.5 rounded-full ${meaning.status === "glossary" ? "bg-primary" : "bg-fg-faint"}`} />
          {meaning.status === "glossary" ? "この文での意味" : "英和辞書（一般的な意味）"}
        </p>
        {isShortened && (
          <AllMeaningsToggle
            className="-mr-2.5"
            controlsId={sensesId}
            isExpanded={isAllShown}
            tone="screen"
            onClick={() => setIsAllShown(current => !current)}
          />
        )}
      </div>
    </div>
  )
}

/**
 * 読解の本文を、api が分けたセグメント（blocks[].segments）のままブロックごとに表示する。単語を押すと単語のカードを開き、用語集の語句（glossary_entry_id）は「この文での意味」を、
 * それ以外は onLookupDictionary で引いた英和辞書の意味を出して、意味が見つかったときだけ onLookupWord を呼ぶ。readAloud を渡すと段落の再生ボタンと読み上げ中の単語の印を出す
 */
export function PassageReader({
  blocks,
  fontSize = "md",
  glossary,
  highlight = null,
  readAloud = null,
  showAllTranslations = false,
  translatedBlocks,
  onLookupDictionary,
  onLookupWord,
  onToggleTranslation,
  onWordCardOpenChange,
}: {
  blocks: AttemptBlock[]
  fontSize?: ReaderFontSize
  glossary: AttemptGlossaryEntry[]
  highlight?: ReaderHighlight | null
  readAloud?: ReaderReadAloud | null
  showAllTranslations?: boolean
  translatedBlocks: Set<number>
  onLookupDictionary: LookupDictionary
  onLookupWord?: (lookup: WordLookupRecord) => void
  onToggleTranslation?: (blockIndex: number) => void
  onWordCardOpenChange?: (isOpen: boolean) => void
}) {
  const [card, setCard] = useState<WordCardState | null>(null)
  const activeWordRef = useRef<HTMLElement | null>(null)
  // 押すたびに増やす。辞書の結果が届いたときに、別の単語を押した・カードを閉じた後なら捨てる
  const requestIdRef = useRef(0)

  const glossaryById = useMemo(() => new Map(glossary.map(entry => [entry.id, entry])), [glossary])
  const codeLabels = useMemo(() => listPassageCodeLabels(blocks), [blocks])

  /**
   * 単語のカードを閉じ、待っている辞書の結果を捨てる（requestIdRef を進める）
   */
  const closeCard = useCallback(() => {
    requestIdRef.current += 1
    setCard(null)
  }, [])

  useEffect(() => {
    if (!card) return
    /**
     * Esc を押したら単語のカードを閉じる
     */
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCard()
    }
    /**
     * カードと単語の外を押したら単語のカードを閉じる
     */
    const closeOnOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (!target.closest("[data-word-card]") && !target.closest("[data-word]")) closeCard()
    }
    window.addEventListener("keydown", closeOnEscape)
    window.addEventListener("mousedown", closeOnOutside)
    return () => {
      window.removeEventListener("keydown", closeOnEscape)
      window.removeEventListener("mousedown", closeOnOutside)
    }
  }, [card, closeCard])

  // 押した単語は、カードを開いている間だけ強調する（全セグメントを描き直さないよう DOM の属性で切り替える）
  useEffect(() => {
    if (activeWordRef.current) activeWordRef.current.dataset.active = card ? "true" : "false"
  }, [card])

  const isCardOpen = card !== null
  useEffect(() => {
    onWordCardOpenChange?.(isCardOpen)
  }, [isCardOpen, onWordCardOpenChange])

  /**
   * 英和辞書で surface を引き、結果をカードの意味に入れる（見つからなければ not_found、失敗したら failed）。見つかったら onLookupWord を呼ぶ。
   * 引いている間に別の単語を押した・カードを閉じたときは、結果を捨てる
   */
  const showDictionaryMeaning = async (requestId: number, surface: string) => {
    /**
     * この問い合わせが、いま開いているカードのものか（後から別の単語を押した・カードを閉じたなら false）を判定する
     */
    const isLatestRequest = () => requestIdRef.current === requestId
    try {
      const result = await onLookupDictionary(surface)
      if (!isLatestRequest()) return
      if (result === null) {
        setCard(current => current && { ...current, meaning: { status: "not_found" } })
        return
      }
      setCard(current => current && {
        ...current,
        meaning: { lemma: result.headword, meaningJa: result.meaningJa, shortMeaningJa: result.shortMeaningJa, status: "dictionary" },
      })
      onLookupWord?.({ glossaryEntryId: null, lemma: result.headword, source: "dictionary", surface })
    } catch {
      if (isLatestRequest()) setCard(current => current && { ...current, meaning: { status: "failed" } })
    }
  }

  /**
   * 押した所が単語なら、その単語の意味のカードを単語の位置に開く。用語集の語句ならすぐ意味を出して onLookupWord を呼び、
   * それ以外は調べている間のカードを出して英和辞書を引く。文字列を選択しているときは開かない
   */
  const openWordCard = (event: React.MouseEvent<HTMLElement>) => {
    const wordElement = (event.target as HTMLElement).closest<HTMLElement>("[data-word]")
    if (!wordElement) return
    // ドラッグで文字列を選択した（コピーしようとしている）ときはカードを出さない
    if (window.getSelection()?.toString()) return

    if (activeWordRef.current) activeWordRef.current.dataset.active = "false"
    activeWordRef.current = wordElement

    const rect = wordElement.getBoundingClientRect()
    const anchor = { bottom: rect.bottom, left: rect.left, top: rect.top }
    const surface = wordElement.dataset.word ?? ""
    const glossaryEntry = glossaryById.get(Number(wordElement.dataset.glossaryEntryId))
    requestIdRef.current += 1

    if (glossaryEntry) {
      setCard({
        anchor,
        id: requestIdRef.current,
        meaning: { lemma: glossaryEntry.lemma, meaningJa: glossaryEntry.meaning_ja, noteJa: glossaryEntry.note_ja, partOfSpeech: glossaryEntry.part_of_speech, status: "glossary" },
        surface,
      })
      onLookupWord?.({ glossaryEntryId: glossaryEntry.id, lemma: glossaryEntry.lemma, source: "glossary", surface })
      return
    }
    // 結果を待つ間もカードは押した位置に出し、意味の部分だけ後から埋める
    setCard({ anchor, id: requestIdRef.current, meaning: { status: "loading" }, surface })
    void showDictionaryMeaning(requestIdRef.current, surface)
  }

  return (
    <>
      <article className={`font-reading leading-[1.8] text-fg ${FONT_SIZE_CLASS[fontSize]}`} onClick={openWordCard}>
        {blocks.map((block, blockIndex) => {
          const isHighlighted = highlight?.blockIndex === blockIndex
          const isReadingBlock = readAloud?.activeBlockIndex === blockIndex
          const reading = readAloud?.reading?.blockIndex === blockIndex ? readAloud.reading : null
          return (
            <MemoizedReaderBlock
              key={blockIndex}
              block={block}
              blockIndex={blockIndex}
              codeLabel={codeLabels[blockIndex]}
              highlightEnd={isHighlighted ? highlight.segmentEnd : null}
              highlightStart={isHighlighted ? highlight.segmentStart : null}
              isPlayingBlock={readAloud?.playingBlockIndex === blockIndex}
              isReadAloudAvailable={readAloud?.isAvailable ?? false}
              isReadingBlock={isReadingBlock}
              // 読み上げ中の段落は、和訳を表示していても英文で出す（音声とハイライトを英文に合わせる。translatedBlocks 自体は変えない）
              isTranslated={!isReadingBlock && block.type !== "code" && block.translation_ja !== null && (showAllTranslations || translatedBlocks.has(blockIndex))}
              readingSegmentEnd={reading?.segmentEnd ?? null}
              readingSegmentStart={reading?.segmentStart ?? null}
              onPlayBlock={readAloud?.onPlayBlock}
              onToggleTranslation={onToggleTranslation}
            />
          )
        })}
      </article>
      {/*
        * 祖先に transform があると（傾けたカードの中に置いたときなど）fixed の位置の基準がその祖先になり、位置がずれて切れるので、単語のカードは body に描画する。
        * カードは押した後にだけ描画するので、document はブラウザで必ずある
        */}
      {/* 単語を押すたびに、「全部の意味」を閉じた状態からカードを出し直す */}
      {card && createPortal(<WordCard key={card.id} card={card} onClose={closeCard} />, document.body)}
    </>
  )
}
