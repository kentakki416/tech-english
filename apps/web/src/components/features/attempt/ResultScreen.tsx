"use client"

import Link from "next/link"
import { type ReactNode, useCallback, useState } from "react"

import type { PassageAttributionResponse, ResultQuestion, SubmittedAttempt } from "@repo/api-schema"

import { AD_SLOT_CONTAINER_CLASS } from "@/components/features/ad/ad-slot-container-class-name"
import { CompletionHero } from "@/components/features/learning-reward/CompletionHero"
import { CompletionStatCard, CompletionStats } from "@/components/features/learning-reward/CompletionStats"
import { BottomActionBar } from "@/components/features/navigation/BottomActionBar"
import { QUESTION_TYPE_LABELS } from "@/components/features/passage/labels"
import { PassageReader, type ReaderHighlight, type ReaderReadAloud } from "@/components/features/passage/PassageReader"
import { SourceMeta } from "@/components/features/passage/SourceMeta"
import { useDictionaryLookup } from "@/components/features/passage/use-dictionary-lookup"
import { useReaderFontSize } from "@/components/features/passage/use-reader-font-size"
import { useRememberedPassageListPath } from "@/components/features/passage/use-remembered-passage-list-path"
import { ReadAloudBar, ReturnToReadingButton } from "@/components/features/read-aloud/ReadAloudBar"
import { useReadAloud } from "@/components/features/read-aloud/use-read-aloud"
import { useReadingAutoScroll } from "@/components/features/read-aloud/use-reading-auto-scroll"
import { ButtonLink } from "@/components/ui/Button"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { ScoreSquares } from "@/components/ui/ScoreSquares"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { buildRetryHref } from "@/features/attempt/attempt-retry"
import { resolveReadingReaction } from "@/features/learning-reward/completion-reaction"
import { describeTimeLimitNote } from "@/features/learning-reward/completion-stats"
import { PARAGRAPH_PLAYBACK_UPSELL, type ProUpsell } from "@/features/plan/pro-upsell"
import type { ReadAloudEntitlements } from "@/features/read-aloud/read-aloud-entitlements"
import { summarizeStreakRewards } from "@/features/streak/streak-rewards"
import { describeXpBreakdownSummary } from "@/features/xp/xp-labels"
import { defineClassNames } from "@/libs/class-names"
import { readPrefersReducedMotion } from "@/libs/prefers-reduced-motion"

import { QuestionTranslationToggle } from "./QuestionTranslationToggle"
import { useIsFirstViewAfterSubmit } from "./use-first-view-after-submit"
import { useScrollToHashQuestion } from "./use-scroll-to-hash-question"
import { WordLookupRow } from "./WordLookupRow"

const CHOICE_LETTERS = ["A", "B", "C", "D"]

/**
 * 取得元のコミットの短い SHA（GitHub の表示に合わせて 7 文字）
 */
const SHORT_SHA_LENGTH = 7

const LINK_CLASS = defineClassNames(`text-fg underline decoration-line-strong underline-offset-2 hover:decoration-primary ${FOCUS_RING_CLASS}`)

const ANSWER_KEY_CHANGED_NOTE = "提出後にこの設問の正解が修正されました（正誤は提出したときの採点のままです）"

/**
 * 正解の印のチェックを、読み上げない SVG で表示する
 */
function CheckIcon() {
  return (
    <svg aria-hidden className="size-3" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" viewBox="0 0 16 16">
      <path d="m3 8.5 3.2 3L13 4.5" />
    </svg>
  )
}

/**
 * 不正解の印の × を、読み上げない SVG で表示する
 */
function CrossIcon() {
  return (
    <svg aria-hidden className="size-3" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.4" viewBox="0 0 16 16">
      <path d="m4 4 8 8M12 4l-8 8" />
    </svg>
  )
}

/**
 * 設問の結果の選択肢 1 行。正解の選択肢と、選んで間違えた選択肢を色で分け、「正解」「あなたの回答」の印と、translation があれば選択肢の和訳を表示する
 */
function ChoiceRow({
  choice,
  index,
  isCorrectChoice,
  isUserChoice,
  translation,
}: {
  choice: string
  index: number
  isCorrectChoice: boolean
  isUserChoice: boolean
  /**
   * 設問の和訳を出しているときの選択肢の和訳（出していないときは null）
   */
  translation: string | null
}) {
  const tone = isCorrectChoice
    ? "border-correct/50 bg-correct-wash"
    : isUserChoice
      ? "border-wrong/50 bg-wrong-wash"
      : "border-transparent"
  return (
    <li className={`flex items-start gap-3 rounded-lg border px-3 py-2 ${tone}`}>
      <span
        className={`grid size-5 shrink-0 place-items-center rounded font-code text-[11px] ${
          isCorrectChoice ? "bg-correct text-on-correct" : isUserChoice ? "bg-wrong text-on-wrong" : "border border-line-strong text-fg-faint"
        }`}
      >
        {CHOICE_LETTERS[index]}
      </span>
      <span className="flex flex-1 flex-col">
        <span className={`font-reading text-[15px] leading-snug ${isCorrectChoice || isUserChoice ? "text-fg" : "text-fg-muted"}`}>{choice}</span>
        {translation !== null && <span className="mt-1 font-ui text-[13px] leading-snug text-fg-muted">{translation}</span>}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-0.5 pt-0.5 text-[11px]">
        {isCorrectChoice && (
          <span className="inline-flex items-center gap-1 text-correct">
            <CheckIcon />
            正解
          </span>
        )}
        {isUserChoice && (
          <span className={`inline-flex items-center gap-1 ${isCorrectChoice ? "text-correct" : "text-wrong"}`}>
            {!isCorrectChoice && <CrossIcon />}
            あなたの回答
          </span>
        )}
      </span>
    </li>
  )
}

/**
 * 出典の文字を、別のタブで開くリンクとして表示する
 */
function ExternalLink({ children, href }: { children: React.ReactNode, href: string }) {
  /**
   * 結果画面を離れないよう別のタブで開く
   */
  return (
    <a className={LINK_CLASS} href={href} rel="noopener noreferrer" target="_blank">
      {children}
    </a>
  )
}

/**
 * 結果画面の出典の区画。取得元の名前・頁の URL・取得時点（コミットの SHA が分かればそのコミット、無ければ取得した日）・ライセンスを、リンク付きで表示する
 */
function AttributionSection({ attribution }: { attribution: PassageAttributionResponse }) {
  const { commit_sha: commitSha, permalink_url: permalinkUrl } = attribution
  return (
    <section className="px-5 py-5 text-xs leading-relaxed text-fg-muted sm:px-6">
      <h2 className="text-sm font-semibold text-fg">出典</h2>
      <div className="mt-2">
        <SourceMeta name={attribution.source_name} />
      </div>
      <dl className="mt-3 space-y-1.5">
        <div className="flex gap-3">
          <dt className="w-20 shrink-0 text-fg-faint">ページ</dt>
          <dd className="min-w-0 truncate">
            <ExternalLink href={attribution.page_url}>{attribution.page_url.replace(/^https?:\/\//, "")}</ExternalLink>
          </dd>
        </div>
        <div className="flex gap-3">
          <dt className="w-20 shrink-0 text-fg-faint">取得時点</dt>
          <dd className="min-w-0 truncate">
            {commitSha !== null && permalinkUrl !== null ? (
              <ExternalLink href={permalinkUrl}>
                コミット <span className="font-code">{commitSha.slice(0, SHORT_SHA_LENGTH)}</span>
              </ExternalLink>
            ) : (
              /**
               * サーバー描画とずれないよう、日付は ISO 文字列の先頭をそのまま出す
               */
              `${attribution.retrieved_at.slice(0, 10)} 時点の内容`
            )}
          </dd>
        </div>
        <div className="flex gap-3">
          <dt className="w-20 shrink-0 text-fg-faint">ライセンス</dt>
          <dd className="min-w-0 truncate">
            <ExternalLink href={attribution.license_url}>{attribution.license_spdx}</ExternalLink>
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-fg-faint">一部を抜粋・改変しています。</p>
    </section>
  )
}

/**
 * 提出した挑戦の結果画面。根拠をハイライトした本文（単語のカード・和訳・読み上げ付き）、正解数・得た XP・時間、設問ごとの正誤と解説、調べた単語、出典を表示する。
 * 設問の行を押すと開閉し、「本文の根拠を見る」でその設問の根拠をハイライトして本文をスクロールする。もう一度解く・次の記事を選ぶ（最後に開いた条件の問題一覧）へのリンクも出す。
 * URL の hash が設問（`#question-<id>`）を指していれば、開いたときにその設問までスクロールする。
 * footerAd（広告の枠）は最後の設問の解説の下に置く
 */
export function ResultScreen({
  footerAd,
  isJustSubmitted,
  readAloudEntitlements,
  result,
  xpTotal,
}: {
  footerAd?: ReactNode
  isJustSubmitted: boolean
  /**
   * 読み上げの Pro だけの使い方を使えるか。使えないものは、押すと Pro の案内を出す
   */
  readAloudEntitlements: ReadAloudEntitlements
  result: SubmittedAttempt
  xpTotal: number | null
}) {
  const { questions } = result
  const correctnessByQuestion = questions.map(question => question.is_correct)
  const firstWrongQuestionWithEvidence = questions.find(question => !question.is_correct && question.evidence !== null)
  const wrongQuestions = questions.filter(question => !question.is_correct)
  const reaction = resolveReadingReaction({ correctCount: result.correct_count, questionCount: result.question_count })
  const isFirstViewAfterSubmit = useIsFirstViewAfterSubmit(result.id, isJustSubmitted)
  useScrollToHashQuestion()
  /**
   * 学習履歴から開いた古い結果では「今日の学習を記録しました」が開いた日のことに読めるので、提出の直後だけ出す（節目のお祝いも開き直しで 2 回出さない）
   */
  const streak = isFirstViewAfterSubmit ? summarizeStreakRewards([result.rewards.streak]) : null

  /**
   * 最初は最初の不正解の設問の根拠をハイライトする（スクロールはしない。画面の上から読み始めるため）
   */
  const [highlightQuestionId, setHighlightQuestionId] = useState<number | null>(firstWrongQuestionWithEvidence?.id ?? null)
  const [openQuestionIds, setOpenQuestionIds] = useState<Set<number>>(
    () => new Set(questions.filter(question => !question.is_correct).map(question => question.id)),
  )
  const [translatedBlocks, setTranslatedBlocks] = useState<Set<number>>(() => new Set())
  /**
   * 和訳を出している設問（結果画面では記録しない）
   */
  const [translatedQuestionIds, setTranslatedQuestionIds] = useState<Set<number>>(() => new Set())
  /**
   * 文字サイズは解答画面で選んだもの（端末に保存したもの）を使う。結果画面では変えない
   */
  const [fontSize] = useReaderFontSize()
  const lookupDictionary = useDictionaryLookup()
  /**
   * 結果画面で聞いた段落は数えない（onBlockListened を渡さない）。開いただけでは再生しない
   */
  const readAloud = useReadAloud({ attemptId: result.id, blocks: result.blocks, canChangeRate: readAloudEntitlements.can_change_playback_rate })
  const { playBlock: playReadAloudBlock } = readAloud
  const autoScroll = useReadingAutoScroll(readAloudEntitlements.can_follow_highlight ? (readAloud.playback?.blockIndex ?? null) : null)
  const { resumeFollowing } = autoScroll
  const [readAloudUpsell, setReadAloudUpsell] = useState<ProUpsell | null>(null)

  const highlightEvidence = questions.find(question => question.id === highlightQuestionId)?.evidence ?? null
  const highlight: ReaderHighlight | null = highlightEvidence
    ? { blockIndex: highlightEvidence.block_index, segmentEnd: highlightEvidence.segment_end, segmentStart: highlightEvidence.segment_start }
    : null

  const elapsedSeconds = result.elapsed_seconds
  const timeLimitSeconds = result.time_limit_seconds
  const retryHref = buildRetryHref(result.passage)
  const passageListPath = useRememberedPassageListPath()

  /**
   * 間違えた設問を全部開き、最初の 1 つへスクロールしてその設問のボタンにフォーカスを移す
   */
  const showWrongAnswers = () => {
    setOpenQuestionIds(current => new Set([...current, ...wrongQuestions.map(question => question.id)]))
    const [firstWrongQuestion] = wrongQuestions
    if (!firstWrongQuestion) return
    window.requestAnimationFrame(() => {
      const target = document.getElementById(`question-${firstWrongQuestion.id}`)
      /**
       * フォーカスを先に移す。後にすると、下の張り付く区画がフォーカスした要素を区画の上へ送るスクロールで、設問へ送るスクロールが止まるため
       */
      target?.querySelector("button")?.focus({ preventScroll: true })
      target?.scrollIntoView({ behavior: readPrefersReducedMotion() ? "instant" : "smooth", block: "start" })
    })
  }

  /**
   * 設問の根拠を本文でハイライトし、根拠の段落を画面の中央へスクロールする。根拠の無い設問では何もしない
   */
  const showEvidence = (question: ResultQuestion) => {
    if (!question.evidence) return
    setHighlightQuestionId(question.id)
    const blockIndex = question.evidence.block_index
    window.requestAnimationFrame(() => {
      /**
       * PC 幅では本文の列の中で、スマホ幅ではページ全体で、根拠の段落を中央に合わせる（どちらも同じ呼び出しでよい）
       */
      document.getElementById(`block-${blockIndex}`)?.scrollIntoView({ behavior: "smooth", block: "center" })
    })
  }

  /**
   * 設問の結果の行を開閉する（開いている設問の ID の集合に足す・から外す）
   */
  const toggleQuestion = (questionId: number) => {
    setOpenQuestionIds((current) => {
      const next = new Set(current)
      if (next.has(questionId)) next.delete(questionId)
      else next.add(questionId)
      return next
    })
  }

  /**
   * 設問の和訳を出し入れする（和訳を出している設問の ID の集合に足す・から外す）
   */
  const toggleQuestionTranslation = (questionId: number) => {
    setTranslatedQuestionIds((current) => {
      const next = new Set(current)
      if (next.has(questionId)) next.delete(questionId)
      else next.add(questionId)
      return next
    })
  }

  /**
   * 本文の段落の和訳を出し入れする（和訳を出している段落の添字の集合に足す・から外す）
   */
  const toggleBlockTranslation = useCallback((blockIndex: number) => {
    setTranslatedBlocks((current) => {
      const next = new Set(current)
      if (next.has(blockIndex)) next.delete(blockIndex)
      else next.add(blockIndex)
      return next
    })
  }, [])

  /**
   * 全文の読み上げを再生・一時停止する。待機中に再生を始めるときは、読み上げ中の段落を追うスクロールも再開する
   */
  const toggleReadAloud = () => {
    if (readAloud.playback === null) resumeFollowing()
    readAloud.togglePlay()
  }

  /**
   * 段落 1 つの読み上げを再生・一時停止し、読み上げ中の段落を追うスクロールを再開する。段落ごとに再生できないときは、Pro の案内を出す
   */
  const playBlock = useCallback((blockIndex: number) => {
    if (!readAloudEntitlements.can_play_by_paragraph) {
      setReadAloudUpsell(PARAGRAPH_PLAYBACK_UPSELL)
      return
    }
    resumeFollowing()
    playReadAloudBlock(blockIndex)
  }, [playReadAloudBlock, readAloudEntitlements.can_play_by_paragraph, resumeFollowing])

  const readerReadAloud: ReaderReadAloud = {
    activeBlockIndex: readAloud.playback?.blockIndex ?? null,
    isAvailable: readAloud.availability === "ready",
    playingBlockIndex: readAloud.playback?.mode === "block" && readAloud.playback.isPlaying ? readAloud.playback.blockIndex : null,
    reading: readAloudEntitlements.can_follow_highlight ? readAloud.reading : null,
    onPlayBlock: playBlock,
  }

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-canvas/95 px-3 backdrop-blur sm:px-4">
        <Link
          className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-sm text-fg-muted hover:bg-raised hover:text-fg ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS}`}
          href={passageListPath}
        >
          <svg aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          問題一覧
        </Link>
        <span className="hidden truncate font-reading text-[15px] text-fg md:block">{result.passage.title}</span>
        {/**
          * 控えめのボタンには厚みが無いので、上端でそろえてボタンの面の高さを合わせる
          */}
        <div className="ml-auto hidden items-start gap-2 lg:flex">
          <ButtonLink href="/" size="sm" variant="ghost">ホームへ</ButtonLink>
          {retryHref !== null && <ButtonLink href={retryHref} size="sm" variant="secondary">もう一度解く</ButtonLink>}
          <ButtonLink href={passageListPath} size="sm">次の記事を選ぶ</ButtonLink>
        </div>
      </header>

      <div className="flex flex-1 flex-col-reverse lg:grid lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_480px]">
        {/**
          * スマホ幅はページ全体がスクロールするが、本文の上でのホイール・タッチで自動スクロールが止まれば足りる
          */}
        <main
          className="border-t border-line pt-8 pr-5 pb-5 pl-1 sm:px-6 lg:overflow-y-auto lg:border-t-0 lg:px-10"
          {...autoScroll.scrollHandlers}
        >
          <div className="mx-auto max-w-3xl">
            <p className="mb-6 pl-11 text-xs text-fg-muted sm:pl-14">
              本文（根拠の箇所をハイライトしています。単語のタップ・和訳・読み上げはここでも使えます）
            </p>
            <PassageReader
              blocks={result.blocks}
              fontSize={fontSize}
              glossary={result.glossary}
              highlight={highlight}
              readAloud={readerReadAloud}
              translatedBlocks={translatedBlocks}
              onLookupDictionary={lookupDictionary}
              onToggleTranslation={toggleBlockTranslation}
            />
          </div>
          {/**
            * 1024px 未満はページの末尾に張り付くボタンの区画の上に 12px あけて止める（区画の高さは区画が測って渡す。測る前は 73px）
            */}
          <div className="pointer-events-none sticky bottom-[calc(var(--bottom-action-bar-h,73px)+12px)] z-10 mx-auto mt-8 max-w-3xl pl-11 sm:pl-14 lg:bottom-0">
            <div className="pointer-events-auto">
              {readAloudEntitlements.can_follow_highlight && readAloud.playback !== null && !autoScroll.isFollowing && <ReturnToReadingButton onClick={resumeFollowing} />}
              <ReadAloudBar
                availability={readAloud.availability}
                blocks={result.blocks}
                canChangeRate={readAloudEntitlements.can_change_playback_rate}
                isShortcutVisible={false}
                playback={readAloud.playback}
                progress={readAloud.progress}
                rate={readAloud.rate}
                upsell={readAloudUpsell}
                onRateChange={readAloud.setRate}
                onStop={readAloud.stop}
                onToggle={toggleReadAloud}
                onUpsellChange={setReadAloudUpsell}
              />
            </div>
          </div>
        </main>

        <aside aria-label="結果と解説" className="bg-surface lg:overflow-y-auto lg:border-l lg:border-line">
          <section aria-label="結果" className="border-b border-line px-5 pt-6 pb-6 sm:px-6">
            <CompletionHero
              hasChime={reaction.motion === "celebrate"}
              isAnimated={isFirstViewAfterSubmit}
              reaction={reaction}
              streak={streak}
              wrongAnswers={reaction.motion === "encourage" ? { count: wrongQuestions.length, onShow: showWrongAnswers } : null}
            >
              {/**
                * 学習履歴から開いた古い結果では、今の累計が「この提出の後の累計」と読めるので、提出の直後だけ累計を足す
                */}
              <CompletionStats footnote={describeXpBreakdownSummary({ breakdown: result.rewards.xp.breakdown, total: isFirstViewAfterSubmit ? xpTotal : null })}>
                <CompletionStatCard
                  format="count"
                  label="正解"
                  note={<ScoreSquares animate results={correctnessByQuestion} size="sm" />}
                  order={0}
                  suffix={` / ${result.question_count}`}
                  tone="correct"
                  value={result.correct_count}
                />
                <CompletionStatCard format="xp" label="得た XP" order={1} tone="xp" value={result.rewards.xp.earned} />
                <CompletionStatCard
                  format="duration"
                  label="時間"
                  note={(
                    <span className={result.is_overtime ? "text-wrong" : undefined}>
                      {describeTimeLimitNote({ elapsedSeconds, isOvertime: result.is_overtime, timeLimitSeconds })}
                    </span>
                  )}
                  order={2}
                  tone="muted"
                  value={elapsedSeconds}
                />
              </CompletionStats>
            </CompletionHero>

            <dl className="mt-5 grid grid-cols-2 gap-x-6 border-t border-line pt-4 text-xs">
              <div>
                <dt className="text-fg-muted">読む速さ</dt>
                <dd className="mt-1 text-fg tabular-nums">
                  <span className="text-sm font-semibold">{result.words_per_minute ?? "―"}</span> WPM
                  <p className="text-fg-faint">設問を解く時間を含む</p>
                </dd>
              </div>
              <div>
                <dt className="text-fg-muted">アシストの使用</dt>
                {/**
                  * 名前・数・単位の間は改行しない空白にし、「問、」「段落」だけが次の行に残らないようにする。
                  * 項目ごとに折り返さない形にすると、行の余りを使えず、数の桁で行数が変わって骨組みとずれる
                  */}
                <dd className="mt-1 leading-relaxed text-fg tabular-nums">
                  {[
                    `和訳 ${result.translated_block_count} 段落`,
                    `設問の和訳 ${result.translated_question_count} 問`,
                    `単語 ${result.word_lookup_count} 回`,
                    `読み上げ ${result.listened_block_count} 段落`,
                  ].map(item => item.replaceAll(" ", "\u00a0")).join("、")}
                </dd>
              </div>
            </dl>
          </section>

          <section aria-label="設問ごとの結果" className="divide-y divide-line border-b border-line">
            {questions.map((question, index) => {
              const isOpen = openQuestionIds.has(question.id)
              const isHighlighted = highlightQuestionId === question.id
              const isTranslated = question.prompt_ja !== null && translatedQuestionIds.has(question.id)
              return (
                <article key={question.id} className="scroll-mt-14 px-5 py-4 sm:px-6 lg:scroll-mt-0" id={`question-${question.id}`}>
                  {/**
                    * 行は高さ 24px なので、上の余白（16px）と下の透明な広がりで押せる範囲を 44px 以上にする。開いているときは下を 4px に抑え、
                    * 開いた中身の設問の「訳」の広がりと重ならないようにする。閉じているときは下の余白（16px）まで広げ、次の設問の行との間に押せない所を残さない
                    */}
                  <button
                    aria-expanded={isOpen}
                    className={`relative flex w-full items-center gap-3 text-left before:absolute before:inset-x-0 before:-top-4 ${FOCUS_RING_CLASS} ${isOpen ? "before:-bottom-1" : "before:-bottom-4"}`}
                    onClick={() => toggleQuestion(question.id)}
                    type="button"
                  >
                    <span className={`size-2.5 shrink-0 rounded-[2px] ${question.is_correct ? "bg-correct" : "border border-wrong"}`} />
                    <span className="text-sm font-semibold text-fg">Q{index + 1}</span>
                    <span className="rounded border border-line-strong px-1.5 text-[11px] text-fg-muted">{QUESTION_TYPE_LABELS[question.type]}</span>
                    <span className={`text-sm ${question.is_correct ? "text-correct" : "text-wrong"}`}>
                      {question.is_correct ? "正解" : question.selected_choice_index === null ? "未回答" : "不正解"}
                    </span>
                    <span aria-hidden className={`ml-auto text-fg-faint transition-transform ${isOpen ? "rotate-180" : ""}`}>▾</span>
                  </button>
                  {isOpen && (
                    <div className="mt-4">
                      <div className="flex items-start gap-3">
                        <p className="flex-1 font-reading text-[16px] leading-relaxed text-fg">{question.prompt}</p>
                        {question.prompt_ja !== null && (
                          <QuestionTranslationToggle isTranslated={isTranslated} onToggle={() => toggleQuestionTranslation(question.id)} />
                        )}
                      </div>
                      {isTranslated && <p className="mt-1.5 font-ui text-[14px] leading-relaxed text-fg-muted">{question.prompt_ja}</p>}
                      <ul className="mt-3 space-y-1.5">
                        {question.choices.map((choice, choiceIndex) => (
                          <ChoiceRow
                            key={choiceIndex}
                            choice={choice}
                            index={choiceIndex}
                            isCorrectChoice={choiceIndex === question.correct_choice_index}
                            isUserChoice={choiceIndex === question.selected_choice_index}
                            translation={isTranslated && question.choices_ja !== null ? question.choices_ja[choiceIndex] : null}
                          />
                        ))}
                      </ul>
                      {/**
                        * 正解はいまの値、正誤は提出時の値なので、提出後に正解が直されると「あなたの回答 B・正解 B・不正解」のように食い違う
                        */}
                      {question.is_answer_key_changed && (
                        <p className="mt-2 text-xs leading-relaxed text-fg-muted">{ANSWER_KEY_CHANGED_NOTE}</p>
                      )}
                      <p className="mt-4 text-[14px] leading-[1.85] text-fg">{question.explanation_ja}</p>
                      {question.evidence !== null && (
                        <button
                          aria-pressed={isHighlighted}
                          className={`mt-3 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS} ${
                            isHighlighted ? "border-primary/60 bg-primary-wash text-primary" : "border-line-strong text-fg-muted hover:text-fg"
                          }`}
                          onClick={() => showEvidence(question)}
                          type="button"
                        >
                          <span aria-hidden className="size-1.5 rounded-full bg-current" />
                          {isHighlighted ? "本文で根拠を表示中" : "本文の根拠を見る"}
                        </button>
                      )}
                    </div>
                  )}
                </article>
              )
            })}
          </section>

          {footerAd && <div className={`border-b border-line px-5 py-6 sm:px-6 ${AD_SLOT_CONTAINER_CLASS}`}>{footerAd}</div>}

          <section className="border-b border-line px-5 py-5 sm:px-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-sm font-semibold text-fg">調べた単語</h2>
              {result.word_lookups.length > 0 && (
                <Link className={`text-xs ${LINK_CLASS}`} href="/vocabulary">単語帳で復習する</Link>
              )}
            </div>
            {result.word_lookups.length === 0 ? (
              <p className="mt-3 text-[13px] text-fg-muted">この挑戦では単語を調べていません。</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {result.word_lookups.map((lookup, index) => <WordLookupRow key={`${lookup.source}-${lookup.lemma}-${index}`} lookup={lookup} />)}
              </ul>
            )}
          </section>

          <AttributionSection attribution={result.attribution} />
        </aside>
      </div>

      {/**
        * 本文までスクロールしても下端に残るよう、2 カラムの外（ページの末尾）に置く。ボタンは文言にかかわらず等分にする
        */}
      <BottomActionBar className="grid auto-cols-[minmax(0,1fr)] grid-flow-col gap-2 px-3 lg:hidden" placement="page-bottom" stickyBelow="lg">
        {retryHref !== null && <ButtonLink isBlock href={retryHref} variant="secondary">もう一度解く</ButtonLink>}
        <ButtonLink isBlock href={passageListPath}>次の記事を選ぶ</ButtonLink>
      </BottomActionBar>
    </div>
  )
}
