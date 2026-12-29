import Link from "next/link"

import { DIFFICULTY_LABELS } from "@/components/features/passage/labels"
import { DifficultyBadge } from "@/components/ui/DifficultyBadge"
import { ProgressBar } from "@/components/ui/ProgressBar"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import {
  describePathReachFigure,
  describeReadingMasteryCaptions,
  type LearningProgress,
  PATH_UNIT_STATE_LABELS,
  type PathUnitState,
} from "@/features/learning-record/learning-progress"
import { formatAccuracyPercent, formatStudyTime } from "@/libs/format"

type Mastery = LearningProgress["mastery"]

/**
 * ユニットの状態の点。色だけで見分けないよう、塗り・半分の塗り・輪・点線の形を変える
 */
const PATH_UNIT_DOT_CLASS: Record<PathUnitState, string> = {
  completed: "border-primary bg-primary",
  current: "border-primary bg-transparent ring-2 ring-primary/40",
  locked: "border-dashed border-line-control bg-transparent",
  stranded: "border-primary bg-linear-to-r from-primary from-50% to-transparent to-50%",
  upcoming: "border-line-control bg-transparent",
}

const PATH_UNIT_LEGEND_STATES: readonly PathUnitState[] = ["completed", "current", "stranded", "upcoming", "locked"]

/**
 * 取り残しと鍵は、そのユニットがあるときだけ凡例に出す
 */
const OPTIONAL_LEGEND_STATES: ReadonlySet<PathUnitState> = new Set(["locked", "stranded"])

/**
 * 到達度の 1 枚のカード。見出しの横に行き先のリンク、下に中身を並べる
 */
function MasteryCard({ children, href, linkLabel, title }: { children: React.ReactNode, href: string, linkLabel: string, title: string }) {
  return (
    <div className="rounded-card border border-line bg-surface p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-bold text-fg">{title}</h3>
        <Link className={`text-xs text-fg-muted underline-offset-2 hover:text-fg hover:underline ${TAP_TARGET_CLASS}`} href={href}>{linkLabel}</Link>
      </div>
      {children}
    </div>
  )
}

/**
 * 大きな数字と単位・その下の説明（1 行ずつ）の 1 組を出す
 */
function MasteryFigure({ captions, unit, value }: { captions: readonly string[], unit: string, value: string }) {
  return (
    <p className="mt-2">
      <span className="font-display text-3xl font-black text-fg tabular-nums">{value}</span>
      <span className="ml-1 text-sm text-fg-muted">{unit}</span>
      {captions.map(caption => (
        <span key={caption} className="block text-xs text-fg-faint">{caption}</span>
      ))}
    </p>
  )
}

/**
 * 読解・単語・文法・学習パスの到達度を 4 枚のカードで出し、見出しの行に読解・単語・文法を合わせたこれまでの学習時間を添える（学習時間が 0 なら出さない）。
 * 読解は解いた問題の数と挑戦した回数（readingAttemptCount）、正答率とアシストなしの正答率（readingNoAssistAccuracyPercent）、難易度ごとの内訳、
 * 単語は定着した単語の数、文法は完了した章の数と全部の章の数、学習パスは今のユニットと、ユニットごとの状態を形の違う点で並べる
 */
export function SkillMastery({
  mastery,
  readingAttemptCount,
  readingNoAssistAccuracyPercent,
  totalStudySeconds,
}: {
  mastery: Mastery
  readingAttemptCount: number
  readingNoAssistAccuracyPercent: number | null
  totalStudySeconds: number
}) {
  const { grammar, path, reading, vocabulary } = mastery
  const pathFigure = describePathReachFigure(path)
  const readingCaptions = describeReadingMasteryCaptions({
    accuracyPercent: reading.accuracy_percent,
    attemptCount: readingAttemptCount,
    noAssistAccuracyPercent: readingNoAssistAccuracyPercent,
  })

  return (
    <section aria-labelledby="skill-mastery-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-base font-semibold text-fg" id="skill-mastery-heading">到達度</h2>
        {totalStudySeconds > 0 && (
          <p className="text-sm text-fg-muted">
            これまでの学習時間 <span className="text-fg tabular-nums">{formatStudyTime(totalStudySeconds)}</span>
          </p>
        )}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <MasteryCard href="/passages" linkLabel="読解の一覧" title="読解">
          <MasteryFigure captions={readingCaptions} unit="問" value={String(reading.passage_count)} />
          {reading.passage_count === 0 ? (
            <p className="mt-3 text-xs text-fg-muted">まだ解いた問題はありません。</p>
          ) : (
            <ul aria-label="難易度ごと" className="mt-3 space-y-1.5 text-xs">
              {reading.by_difficulty.map(row => (
                <li key={row.difficulty} className="grid grid-cols-[5.5rem_minmax(0,1fr)_3rem] items-center gap-2">
                  <DifficultyBadge label={DIFFICULTY_LABELS[row.difficulty]} level={row.difficulty} />
                  <span className="text-fg-muted tabular-nums">{row.passage_count} 問</span>
                  <span className="text-right text-fg tabular-nums">{formatAccuracyPercent(row.accuracy_percent)}</span>
                </li>
              ))}
            </ul>
          )}
        </MasteryCard>

        <MasteryCard href="/vocabulary/words?status=mastered" linkLabel="単語の一覧" title="単語">
          <MasteryFigure captions={["定着した単語"]} unit="語" value={String(vocabulary.mastered_count)} />
          {vocabulary.mastered_count === 0 && (
            <p className="mt-3 text-xs text-fg-muted [word-break:auto-phrase]">30 日後の復習でも「覚えた」を付けた単語が、ここに数えられます。</p>
          )}
        </MasteryCard>

        <MasteryCard href="/grammar" linkLabel="文法の目次" title="文法">
          <MasteryFigure captions={["完了した章（節を全部終えて章末テストを受けた章）"]} unit={`/ ${grammar.chapter_count} 章`} value={String(grammar.completed_chapter_count)} />
          <ProgressBar
            className="mt-3"
            label="完了した章の割合"
            size="sm"
            value={grammar.chapter_count === 0 ? 0 : grammar.completed_chapter_count / grammar.chapter_count}
          />
        </MasteryCard>

        <MasteryCard href="/" linkLabel="ホームのパス" title="学習パス">
          <MasteryFigure
            captions={[`終えたユニット ${path.completed_unit_count} / ${path.unit_states.length}`]}
            unit={pathFigure.suffix}
            value={pathFigure.value}
          />
          <ol aria-label="ユニットごとの状態" className="mt-3 flex flex-wrap gap-1.5">
            {path.unit_states.map((state, index) => (
              <li key={index} className={`size-3.5 rounded-full border-2 ${PATH_UNIT_DOT_CLASS[state]}`} title={`ユニット ${index + 1}：${PATH_UNIT_STATE_LABELS[state]}`}>
                <span className="sr-only">ユニット {index + 1}：{PATH_UNIT_STATE_LABELS[state]}</span>
              </li>
            ))}
          </ol>
          <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-fg-faint">
            {PATH_UNIT_LEGEND_STATES.filter(state => !OPTIONAL_LEGEND_STATES.has(state) || path.unit_states.includes(state)).map(state => (
              <li key={state} className="flex items-center gap-1">
                <span aria-hidden className={`size-2.5 rounded-full border-2 ${PATH_UNIT_DOT_CLASS[state]}`} />
                {PATH_UNIT_STATE_LABELS[state]}
              </li>
            ))}
          </ul>
        </MasteryCard>
      </div>
    </section>
  )
}
