import { unstable_rethrow } from "next/navigation"

import type { GrammarPublicExercise } from "@repo/api-schema"

import { GrammarChapterLockGuidance } from "@/components/features/plan/GrammarChapterLockGuidance"
import { Panel } from "@/components/ui/Panel"
import { grammarContentApi } from "@/features/grammar/grammar-content.api"
import { buildGrammarExercisesHref, formatGrammarSectionNumber, GRAMMAR_EXERCISES_ID, type GrammarSectionPosition } from "@/features/grammar/grammar-toc"
import { loadSectionLearnerState } from "@/features/grammar/load-section-learner"
import { resolveSectionNextStep } from "@/features/grammar/section-complete"
import { formatMonthDayInTimeZone } from "@/libs/format"
import { buildSignInHref } from "@/libs/sign-in-redirect"

import { GrammarExerciseArea } from "./GrammarExerciseArea"
import { GrammarExerciseSlot } from "./GrammarExerciseSlot"
import { GrammarExerciseUnavailable } from "./GrammarExerciseUnavailable"

/**
 * 節の設問を、本文と同じ取得（キャッシュ）の節の中身から取り出して返す。取れなかったら null を返し、Next.js の内部の例外は投げ直す
 */
const loadExercises = async (sectionKey: string) => {
  try {
    return (await grammarContentApi.getSection(sectionKey)).exercises
  } catch (error) {
    unstable_rethrow(error)
    return null
  }
}

/**
 * 設問と自分の進みを取得して、確認問題の区画・ログイン前の枠（最初の 4 択を見本に出し、ログインの後にこの区画へ戻す）・読み込めない区画・
 * 鍵の案内（今のプランで問題に鍵のかかる章）のどれかを出す
 */
export async function GrammarExerciseLoader({ position }: { position: GrammarSectionPosition }) {
  const { chapter, section } = position
  const [exercises, learner] = await Promise.all([loadExercises(section.key), loadSectionLearnerState(section.key)])
  if (learner.status === "signed_out") {
    return (
      <GrammarExerciseSlot
        exerciseCount={section.exercise_count}
        sampleExercise={exercises?.find((exercise): exercise is Extract<GrammarPublicExercise, { type: "choice" }> => exercise.type === "choice") ?? null}
        signInHref={buildSignInHref(buildGrammarExercisesHref(section.key))}
      />
    )
  }
  /**
   * 設問が取れなかったときは本文の側がエラーか 404 を出すので、ここは読み込み直しだけを出す
   */
  if (exercises === null || learner.status === "unavailable") return <GrammarExerciseUnavailable />
  if (learner.progress.locked_chapter_keys.includes(chapter.key)) {
    return (
      <Panel as="div" className="mt-8 scroll-mt-24" id={GRAMMAR_EXERCISES_ID}>
        <GrammarChapterLockGuidance readHref={null} />
      </Panel>
    )
  }

  const { completed_at: completedAt } = learner.sectionProgress
  const nextStep = resolveSectionNextStep(position, learner.progress)
  return (
    <GrammarExerciseArea
      completedDateLabel={completedAt === null ? null : formatMonthDayInTimeZone(completedAt, learner.timeZone)}
      exercises={exercises}
      isNextGradedTest={nextStep.isGradedTest}
      learnerId={learner.learnerId}
      next={nextStep.link}
      nextUp={nextStep.nextUp}
      progress={learner.sectionProgress}
      sectionLabel={formatGrammarSectionNumber(chapter.number, section.number)}
      sectionMinutes={section.minutes}
      xpTotal={learner.xpTotal}
    />
  )
}
