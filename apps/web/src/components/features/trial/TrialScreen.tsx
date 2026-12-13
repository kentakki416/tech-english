"use client"

import { useEffect, useRef, useState, useTransition } from "react"

import type { AttemptQuestion, GetTrialPassageResponse, GradeTrialPassageResponse, TrialResultQuestion } from "@repo/api-schema"

import { gradeTrialPassageAction } from "@/app/try/actions"
import { AttributionNote } from "@/components/features/attempt/AttributionNote"
import { QuestionTranslationToggle } from "@/components/features/attempt/QuestionTranslationToggle"
import { GitHubSignInButton } from "@/components/features/auth/GitHubSignInButton"
import { SignInConsentNote } from "@/components/features/auth/SignInConsentNote"
import { DIFFICULTY_LABELS } from "@/components/features/passage/labels"
import { PassageReader } from "@/components/features/passage/PassageReader"
import { buildButtonClassName } from "@/components/ui/button-class-name"
import { ChoiceOption } from "@/components/ui/ChoiceOption"
import { DifficultyBadge } from "@/components/ui/DifficultyBadge"
import { Panel } from "@/components/ui/Panel"
import { startGitHubOAuthAction } from "@/features/auth/auth.actions"
import { resolveChoiceDisplayState } from "@/features/grammar/exercise-text"
import { buildTrialGradeRequest, isEveryTrialQuestionAnswered, type TrialAnswers } from "@/features/trial/trial-answers"
import { defineClassNames } from "@/libs/class-names"

const ERROR_MESSAGES: Record<"failed" | "replaced", string> = {
  failed: "採点できませんでした。通信を確かめて、もう一度押してください。",
  replaced: "試せる問題が入れ替わりました。頁を読み込み直してください。",
}

/**
 * 英和辞書を引かずに、いつも見つからない（null）を返す
 */
const lookUpNothing = async () => null

/**
 * 本文の用語集の語句（PassageReader が data-glossary-entry-id を付ける）に点線の下線を引く。
 * 押せる語句は hover の色でしか分からず、hover の無いスマートフォンでは、どこを押せば意味が出るかが分からないため
 */
const GLOSSARY_MARK_CLASS = defineClassNames("[&_[data-glossary-entry-id]]:underline [&_[data-glossary-entry-id]]:decoration-primary/70 [&_[data-glossary-entry-id]]:decoration-dotted [&_[data-glossary-entry-id]]:decoration-2 [&_[data-glossary-entry-id]]:underline-offset-4")

/**
 * 集合に value が無ければ足し、あれば除いた新しい集合を返す
 */
const toggleSetValue = <T,>(values: Set<T>, value: T): Set<T> => {
  const nextValues = new Set(values)
  if (nextValues.has(value)) nextValues.delete(value)
  else nextValues.add(value)
  return nextValues
}

/**
 * 設問 1 つを、番号・問い（「訳」で和訳）・4 択の選択肢で表示する。採点の前は選択肢を押すと onChoose を呼び、
 * 採点の後（result がある）は正解・自分の回答の印と、正誤・解説・本文の根拠を表示する
 */
function TrialQuestion({
  number,
  question,
  result,
  selectedIndex,
  onChoose,
}: {
  number: number
  question: AttemptQuestion
  result: TrialResultQuestion | null
  selectedIndex: number | null
  onChoose: (choiceIndex: number) => void
}) {
  const [isTranslated, setIsTranslated] = useState(false)
  const headingId = `trial-question-${question.id}`

  return (
    <section aria-labelledby={headingId} className="border-t border-line pt-6">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-fg-muted">Q{number}</p>
        {question.prompt_ja !== null && (
          <QuestionTranslationToggle isTranslated={isTranslated} onToggle={() => setIsTranslated(current => !current)} />
        )}
      </div>
      <h3 className="mt-2 font-reading text-[17px] leading-relaxed text-fg" id={headingId} lang="en">{question.prompt}</h3>
      {isTranslated && <p className="mt-1.5 font-ui text-[14px] leading-relaxed text-fg-muted">{question.prompt_ja}</p>}
      <ul className="mt-4 space-y-2.5">
        {question.choices.map((choice, choiceIndex) => (
          <li key={choiceIndex}>
            <ChoiceOption
              index={choiceIndex}
              isUserChoice={result?.selected_choice_index === choiceIndex}
              lang="en"
              state={resolveChoiceDisplayState({
                answeredIndex: result?.selected_choice_index ?? null,
                choiceIndex,
                correctIndex: result?.correct_choice_index ?? null,
                selectedIndex,
              })}
              onSelect={result ? undefined : () => onChoose(choiceIndex)}
            >
              {choice}
              {isTranslated && question.choices_ja !== null && (
                <span className="mt-1 block font-ui text-[13px] leading-snug text-fg-muted" lang="ja">{question.choices_ja[choiceIndex]}</span>
              )}
            </ChoiceOption>
          </li>
        ))}
      </ul>
      {result && (
        <div className="mt-3 rounded-control bg-raised p-4">
          <p className={`text-sm font-bold ${result.is_correct ? "text-correct" : "text-wrong"}`}>{result.is_correct ? "正解" : "不正解"}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-fg">{result.explanation_ja}</p>
          <p className="mt-3 text-xs text-fg-muted">本文の根拠</p>
          <blockquote className="mt-1 border-l-2 border-line-strong pl-3 font-reading text-[15px] leading-relaxed text-fg" lang="en">
            {result.evidence_quote}
          </blockquote>
        </div>
      )}
    </section>
  )
}

/**
 * 採点の結果（正解の数）と、続けるためのログインの案内（GitHub でログインするボタンと規約への同意の文）を表示する。表示したときに結果の見出しへフォーカスを移す
 */
function TrialResult({ grading }: { grading: GradeTrialPassageResponse }) {
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  return (
    <Panel aria-labelledby="trial-result-heading" className="mt-10">
      <h2 className="text-sm font-bold text-fg-muted outline-none" id="trial-result-heading" ref={headingRef} tabIndex={-1}>結果</h2>
      <p className="mt-1 text-fg">
        <span className="font-display text-[40px] leading-none font-black tabular-nums">{grading.correct_count}</span>
        <span className="ml-1.5 text-sm text-fg-muted">/ {grading.question_count} 問 正解</span>
      </p>
      <h3 className="mt-6 text-lg font-bold text-fg">続きはログインして</h3>
      <p className="mt-2 text-sm leading-relaxed text-fg-muted">
        ログインすると、毎日新しい問題を解けます。解いた記録・連続学習日数・出会った単語が残り、単語帳で復習できます。この 1 問の結果は保存されません。
      </p>
      <GitHubSignInButton action={startGitHubOAuthAction} className="mt-5" />
      <SignInConsentNote />
    </Panel>
  )
}

/**
 * ログインせずに 1 問試す画面。問題の題名・難易度・語数と、本文（用語集の語句を押すと意味、段落の「訳」で和訳）・出典・設問を表示し、
 * すべての設問に答えると採点できる（gradeTrialPassageAction。回答は保存しない）。採点の後は設問ごとの正誤・解説と、結果とログインの案内を表示する
 */
export function TrialScreen({ trial }: { trial: GetTrialPassageResponse }) {
  const [answers, setAnswers] = useState<TrialAnswers>({})
  const [translatedBlocks, setTranslatedBlocks] = useState<Set<number>>(new Set())
  const [grading, setGrading] = useState<GradeTrialPassageResponse | null>(null)
  const [error, setError] = useState<"failed" | "replaced" | null>(null)
  const [isPending, startTransition] = useTransition()

  const { passage, questions } = trial
  const resultByQuestionId = new Map(grading?.questions.map(question => [question.id, question]))
  const unansweredCount = questions.filter(question => answers[question.id] === undefined).length
  const isGradable = isEveryTrialQuestionAnswered(questions, answers) && !isPending

  /**
   * 選んだ回答を api で採点する。失敗したら理由を出し、回答はそのまま残す
   */
  const grade = () => {
    startTransition(async () => {
      setError(null)
      const response = await gradeTrialPassageAction(passage.id, buildTrialGradeRequest(questions, answers))
      if ("error" in response) {
        setError(response.error)
        return
      }
      setGrading(response.result)
    })
  }

  return (
    <>
      <p className="text-xs font-bold text-primary">ログインせずに 1 問試す</p>
      <h1 className="mt-2 font-reading text-[24px] leading-snug font-semibold text-fg sm:text-[30px]" lang="en">{passage.title}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-fg-muted">
        <DifficultyBadge label={DIFFICULTY_LABELS[passage.difficulty]} level={passage.difficulty} />
        <span>{passage.word_count} 語</span>
        <span>設問 {questions.length} 問</span>
        <span>回答は保存されません</span>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-fg-muted">
        英文を読んで、4 択の設問に答えてください。点線の下線の語句を押すと、この文での意味が出ます。段落番号の下の「訳」で和訳に切り替わります。
      </p>

      <div className={`mt-6 ${GLOSSARY_MARK_CLASS}`}>
        <PassageReader
          blocks={trial.blocks}
          fontSize="sm"
          glossary={trial.glossary}
          translatedBlocks={translatedBlocks}
          /**
           * 試せる問題は用語集の語句だけが押せる（英和辞書の API はログインが要る）ので、辞書は引かない
           */
          onLookupDictionary={lookUpNothing}
          onToggleTranslation={blockIndex => setTranslatedBlocks(current => toggleSetValue(current, blockIndex))}
        />
        <AttributionNote attribution={trial.attribution} />
      </div>

      <h2 className="mt-10 text-lg font-bold text-fg">設問</h2>
      <div className="mt-4 space-y-8">
        {questions.map((question, index) => (
          <TrialQuestion
            key={question.id}
            number={index + 1}
            question={question}
            result={resultByQuestionId.get(question.id) ?? null}
            selectedIndex={answers[question.id] ?? null}
            onChoose={choiceIndex => setAnswers(current => ({ ...current, [question.id]: choiceIndex }))}
          />
        ))}
      </div>

      {grading ? (
        <TrialResult grading={grading} />
      ) : (
        <div className="sticky bottom-0 z-10 -mx-4 mt-10 flex items-center justify-between gap-3 border-t border-line bg-canvas/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur sm:-mx-6 sm:px-6">
          <div className="min-w-0 text-sm">
            {error ? (
              <p className="text-wrong" role="alert">
                {ERROR_MESSAGES[error]}
                {error === "replaced" && (
                  <button className="ml-1 underline underline-offset-2" onClick={() => window.location.reload()} type="button">読み込み直す</button>
                )}
              </p>
            ) : (
              <p className="text-fg-muted" aria-live="polite">{unansweredCount > 0 ? `あと ${unansweredCount} 問` : "すべて答えました"}</p>
            )}
          </div>
          <button
            className={buildButtonClassName({ isBusy: isPending, isDisabled: !isGradable && !isPending, size: "md" })}
            disabled={!isGradable}
            onClick={grade}
            type="button"
          >
            {isPending ? "採点中…" : "採点する"}
          </button>
        </div>
      )}
    </>
  )
}
