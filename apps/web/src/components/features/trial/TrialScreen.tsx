"use client"

import { useEffect, useRef, useState, useTransition } from "react"

import type { AttemptQuestion, GetTrialPassageResponse, GradeTrialPassageResponse, TrialResultQuestion } from "@repo/api-schema"

import { gradeTrialPassageAction, type GradeTrialPassageError } from "@/app/try/actions"
import { AttributionNote } from "@/components/features/attempt/AttributionNote"
import { QuestionExplanation } from "@/components/features/attempt/QuestionExplanation"
import { QuestionTranslationToggle } from "@/components/features/attempt/QuestionTranslationToggle"
import { useEvidenceHighlight } from "@/components/features/attempt/use-evidence-highlight"
import { GitHubSignInButton } from "@/components/features/auth/GitHubSignInButton"
import { SignInConsentNote } from "@/components/features/auth/SignInConsentNote"
import { CompletionHero } from "@/components/features/learning-reward/CompletionHero"
import { CompletionStatCard, CompletionStats } from "@/components/features/learning-reward/CompletionStats"
import { BottomActionBar } from "@/components/features/navigation/BottomActionBar"
import { DIFFICULTY_LABELS } from "@/components/features/passage/labels"
import { PassageInlineText } from "@/components/features/passage/PassageInlineText"
import { PassageReader } from "@/components/features/passage/PassageReader"
import { Button } from "@/components/ui/Button"
import { resolveChoiceOptionState } from "@/components/ui/choice-option-state"
import { ChoiceOption } from "@/components/ui/ChoiceOption"
import { DifficultyBadge } from "@/components/ui/DifficultyBadge"
import { Panel } from "@/components/ui/Panel"
import { ScoreSquares } from "@/components/ui/ScoreSquares"
import { startGitHubOAuthAction } from "@/features/auth/auth.actions"
import { resolveReadingReaction } from "@/features/learning-reward/completion-reaction"
import { buildTrialGradeRequest, countUnansweredTrialQuestions, type TrialAnswers } from "@/features/trial/trial-answers"

const ERROR_MESSAGES: Record<GradeTrialPassageError, string> = {
  busy: "混み合っています。少し待ってから、もう一度押してください。",
  failed: "採点できませんでした。通信を確かめて、もう一度押してください。",
  replaced: "試せる問題が入れ替わりました。新しい問題で答え直してください。",
}

/**
 * 英和辞書を引かずに、いつも見つからない（null）を返す
 */
const lookUpNothing = async () => null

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
 * 採点の後（result がある）は正解・自分の回答の印と、正誤・解説と「本文の根拠を見る」（押すと設問の結果を渡して onShowEvidence を呼ぶ）を表示する
 */
function TrialQuestion({
  isShowingEvidence,
  number,
  question,
  result,
  selectedIndex,
  onChoose,
  onShowEvidence,
}: {
  /**
   * 本文でこの設問の根拠をハイライトしているか
   */
  isShowingEvidence: boolean
  number: number
  question: AttemptQuestion
  result: TrialResultQuestion | null
  selectedIndex: number | null
  onChoose: (choiceIndex: number) => void
  onShowEvidence: (result: TrialResultQuestion) => void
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
      <h3 className="mt-2 font-reading text-[17px] leading-relaxed text-fg" id={headingId} lang="en"><PassageInlineText canHangAfter text={question.prompt} /></h3>
      {isTranslated && question.prompt_ja !== null && <p className="mt-1.5 font-ui text-[14px] leading-relaxed text-fg-muted"><PassageInlineText text={question.prompt_ja} /></p>}
      <ul className="mt-4 space-y-2.5">
        {question.choices.map((choice, choiceIndex) => (
          <li key={choiceIndex}>
            <ChoiceOption
              index={choiceIndex}
              isUserChoice={result?.selected_choice_index === choiceIndex}
              lang="en"
              state={resolveChoiceOptionState({
                answeredIndex: result?.selected_choice_index ?? null,
                choiceIndex,
                correctIndex: result?.correct_choice_index ?? null,
                selectedIndex,
              })}
              translation={isTranslated && question.choices_ja !== null ? <PassageInlineText text={question.choices_ja[choiceIndex]} /> : undefined}
              onSelect={result ? undefined : () => onChoose(choiceIndex)}
            >
              <PassageInlineText canHangAfter text={choice} />
            </ChoiceOption>
          </li>
        ))}
      </ul>
      {result && (
        <div className="mt-4">
          <p className={`text-sm ${result.is_correct ? "text-correct" : "text-wrong"}`}>{result.is_correct ? "正解" : "不正解"}</p>
          <QuestionExplanation
            className="mt-2"
            evidence={result.evidence === null ? null : { isShowing: isShowingEvidence, onShow: () => onShowEvidence(result) }}
            explanation={result.explanation_ja}
          />
        </div>
      )}
    </section>
  )
}

/**
 * 採点の結果（ルミの反応・正解の数の札）と、続けるためのログインの案内（GitHub でログインするボタンと規約への同意の文）を表示する
 */
function TrialResult({ grading }: { grading: GradeTrialPassageResponse }) {
  const reaction = resolveReadingReaction({ correctCount: grading.correct_count, questionCount: grading.question_count })

  return (
    <Panel aria-label="結果" className="mt-10">
      <CompletionHero
        extra={(
          <div className="mt-6 border-t border-line pt-5">
            <h3 className="text-base font-bold text-fg">続きはログインして</h3>
            <p className="mx-auto mt-2 max-w-[40em] text-sm leading-relaxed text-fg-muted [word-break:auto-phrase]">
              ログインすると、毎日新しい問題を解けます。解いた記録・連続学習日数・出会った単語が残り、単語帳で復習できます。この 1{"\u00a0"}問の結果は保存されません。
            </p>
            <GitHubSignInButton action={startGitHubOAuthAction} className="mt-5" />
            <SignInConsentNote />
          </div>
        )}
        hasChime={reaction.motion === "celebrate"}
        isAnimated
        reaction={reaction}
        streak={null}
        wrongAnswers={null}
      >
        <CompletionStats footnote={null}>
          <CompletionStatCard
            format="count"
            label="正解"
            note={<ScoreSquares animate results={grading.questions.map(question => question.is_correct)} size="sm" />}
            order={0}
            suffix={` / ${grading.question_count}`}
            tone="correct"
            value={grading.correct_count}
          />
        </CompletionStats>
      </CompletionHero>
    </Panel>
  )
}

/**
 * ログインせずに 1 問試す画面。問題の題名・難易度・語数と、本文（用語集の語句を押すと意味、段落の「訳」で和訳）・出典・設問を表示し、
 * すべての設問に答えると採点できる（gradeTrialPassageAction。回答は保存しない）。採点の後は設問ごとの正誤・解説と、結果とログインの案内を表示し、結果までスクロールする。
 * 採点の後は本文で根拠をハイライトし、設問の「本文の根拠を見る」でその設問の根拠に切り替えて本文をスクロールする
 */
export function TrialScreen({ trial }: { trial: GetTrialPassageResponse }) {
  const [answers, setAnswers] = useState<TrialAnswers>({})
  const [translatedBlocks, setTranslatedBlocks] = useState<Set<number>>(new Set())
  const [grading, setGrading] = useState<GradeTrialPassageResponse | null>(null)
  const [error, setError] = useState<GradeTrialPassageError | null>(null)
  const [isPending, startTransition] = useTransition()
  const resultRef = useRef<HTMLDivElement>(null)

  const { passage, questions } = trial
  const resultByQuestionId = new Map(grading?.questions.map(question => [question.id, question]))
  const { highlight, highlightQuestionId, showEvidence } = useEvidenceHighlight(grading?.questions ?? [])
  const unansweredCount = countUnansweredTrialQuestions(questions, answers)

  /**
   * 採点のボタンは設問の下にあり、結果は設問の解説が開いて伸びた後の末尾に出るので、結果まで送る
   */
  useEffect(() => {
    if (grading) resultRef.current?.scrollIntoView({ block: "start" })
  }, [grading])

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
      {/**
        * 見出し（h1）は本文の最初のブロックが持つので、題名は解答の画面の上の帯と同じく見出しにしない
        */}
      <p className="mt-2 truncate font-reading text-[15px] text-fg" lang="en"><PassageInlineText text={passage.title} /></p>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-fg-muted">
        <DifficultyBadge label={DIFFICULTY_LABELS[passage.difficulty]} level={passage.difficulty} />
        <span>{passage.word_count} 語</span>
        <span>設問 {questions.length} 問</span>
        <span>回答は保存されません</span>
      </div>
      <p className="mt-4 max-w-[40em] text-sm leading-relaxed text-fg-muted [word-break:auto-phrase]">
        英文を読んで、4 択の設問に答えてください。点線の下線の語句を押すと、この文での意味が出ます。段落番号の下の「訳」で和訳に切り替わります。
      </p>

      <div className="mt-6">
        <PassageReader
          blocks={trial.blocks}
          fontSize="sm"
          glossary={trial.glossary}
          highlight={highlight}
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
            isShowingEvidence={highlightQuestionId === question.id}
            number={index + 1}
            question={question}
            result={resultByQuestionId.get(question.id) ?? null}
            selectedIndex={answers[question.id] ?? null}
            onChoose={choiceIndex => setAnswers(current => ({ ...current, [question.id]: choiceIndex }))}
            onShowEvidence={showEvidence}
          />
        ))}
      </div>

      {grading ? (
        <div ref={resultRef} className="scroll-mt-4">
          <TrialResult grading={grading} />
        </div>
      ) : (
        /**
         * 640px 未満は設問の下のボタンが画面の外に出るので、画面の下端に張り付かせる。頁の左右の余白（px-4）の分だけ広げて端まで地を敷く
         */
        <BottomActionBar className="-mx-4 mt-10 px-4 sm:mx-0 sm:px-0" placement="page-bottom">
          <div className="flex items-center justify-between gap-3">
            {error ? (
              <p className="min-w-0 text-sm text-wrong" role="alert">{ERROR_MESSAGES[error]}</p>
            ) : (
              <p aria-live="polite" className="min-w-0 text-sm text-fg-muted">{unansweredCount > 0 ? `あと ${unansweredCount} 問` : "すべて答えました"}</p>
            )}
            <Button disabled={unansweredCount > 0} isBusy={isPending} size="md" variant="primary" onClick={grade}>
              {isPending ? "採点しています" : "採点する"}
            </Button>
          </div>
        </BottomActionBar>
      )}
    </>
  )
}
