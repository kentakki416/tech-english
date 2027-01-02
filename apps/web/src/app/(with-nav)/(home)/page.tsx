import type { Metadata } from "next"

import { AD_SLOT_CONTAINER_CLASS } from "@/components/features/ad/ad-slot-container-class-name"
import { AdSlot } from "@/components/features/ad/AdSlot"
import { BottomNotice } from "@/components/features/home/BottomNotice"
import { ResumeAttemptNotice } from "@/components/features/home/ResumeAttemptNotice"
import { TodayPanel } from "@/components/features/home/TodayPanel"
import { hasStudiedToday } from "@/components/features/navigation/streak-status"
import { PathBoard } from "@/components/features/path/PathBoard"
import { PathBoardEmpty } from "@/components/features/path/PathBoardEmpty"
import { PathBoardUnavailable } from "@/components/features/path/PathBoardUnavailable"
import { RESCUE_NOTICE_STORAGE_KEY } from "@/components/features/streak/rescue-notice-store"
import { ButtonLink } from "@/components/ui/Button"
import { attemptApi } from "@/features/attempt/attempt.api"
import { grammarContentApi } from "@/features/grammar/grammar-content.api"
import { grammarProgressApi } from "@/features/grammar/grammar-progress.api"
import { findGrammarRetakeTestAfterAllChapters, type GrammarRetakeTest } from "@/features/grammar/grammar-toc"
import {
  describeResumableAttempt,
  determineHomeState,
  findResumableAttempt,
  getHourInTimeZone,
  resolveHomePathStatus,
  resolveHomePrimaryAction,
  shouldLumiSleep,
  shouldRecommendPassage,
  summarizeWeeklyGoal,
} from "@/features/home/home-state"
import { getUserStats } from "@/features/learning-record/get-user-stats"
import { resolveStudyPlanSetupHref } from "@/features/learning-record/weekly-plan"
import { EMPTY_PASSAGE_FILTER } from "@/features/passage/passage-query"
import { passageApi } from "@/features/passage/passage.api"
import { countCompletedTiles, findCurrentTile, hasCompletedTileOnDate, hasLockedTile } from "@/features/path/path-labels"
import { pathApi } from "@/features/path/path.api"
import { getUserPlan } from "@/features/plan/get-user-plan"
import { buildPlanPageHref, describePromoEndingNotice, describeTrialEndingHomeNotice } from "@/features/plan/plan-page"
import { buildRescueNoticeMessage, findRecentRescuedDates } from "@/features/streak/streak-rescue"
import { getUser } from "@/features/user/get-user"
import { vocabularyApi } from "@/features/vocabulary/vocabulary.api"
import { ignoreUnlessNavigation, redirectIfSessionRejected } from "@/libs/session"

import { acknowledgePathCelebrationsAction } from "./actions"

export const metadata: Metadata = {
  title: "ホーム",
}

/**
 * 値は最後に知らせた全員 Pro の期間の終わり（プランの `ends_at`）。期間を延ばして終わりが変われば、また知らせる
 */
const PROMO_ENDING_NOTICE_STORAGE_KEY = "tech-english:promo-ending-notice"

const TRIAL_ENDING_NOTICE_STORAGE_KEY = "tech-english:trial-ending-notice"

/**
 * 文法の目次と自分の文法の進みを取得し、見える章をすべて終えた後の章末テストの受け直しの行き先を返す（無ければ null）
 */
const loadGrammarRetakeTest = async (): Promise<GrammarRetakeTest | null> => {
  const [catalog, progress] = await Promise.all([grammarContentApi.getCatalog(), grammarProgressApi.get()])
  return findGrammarRetakeTestAfterAllChapters(catalog, progress)
}

/**
 * ホームの画面。今日の記録のパネル（連続学習日数・今日の目安・週の目標と今週の予定・単語の復習・挑戦中の読解の再開の知らせ。予定が無ければ予定を決めるカード）と、学習パスのボード（読み込めない・章が無いときはその案内）を表示する。
 * ボードの主要ボタンで次のマスへ進み、演出を見せたマスは acknowledgePathCelebrationsAction で api に記録する。
 * 画面の下には、救済が効いた後の知らせか、api が全員 Pro の期間の終わりの知らせを出すとした人への終わる日時の知らせ（プランの画面へのリンク付き）を 1 つだけ出す
 */
export default async function HomePage() {
  // 統計は状態の判定と連続学習日数に要るので、失敗はページのエラーにする。単語帳・挑戦中・パスの取得は、失敗してもその部分を出さないか、
  // ボードの場所に読み込めなかったことを出すだけにする。ユーザーはタイムゾーン（夜のルミの姿勢・今日マスを進めたか・全員 Pro の期間と無料体験の終わりの日時）にだけ使うので、
  // 取れなければルミを `idle` にし、今日マスを進めていないとして扱い、終わりの知らせを出さない。プランは終わりの知らせにだけ使うので、取れなければ知らせを出さない
  const [userStats, vocabularySummary, inProgressAttempts, path, user, userPlan] = await Promise.all([
    getUserStats(),
    vocabularyApi.getSummary().catch(() => null),
    attemptApi.getInProgressList().catch(() => null),
    pathApi.get().catch(() => null),
    getUser().catch(ignoreUnlessNavigation),
    getUserPlan().catch(ignoreUnlessNavigation),
  ]).catch(redirectIfSessionRejected)

  // ナビの明かりの点と同じ判定を使い、ナビとパネルで「今日学習したか」が食い違わないようにする
  const isTodayStudied = hasStudiedToday(userStats.streak)
  const vocabularyDueCount = vocabularySummary?.today_review_count ?? null
  const pathStatus = resolveHomePathStatus(path)
  // 受け直しを出すのは全部の章を終えたときだけなので、そのときだけ読む（ほかの状態のホームの読み込みを増やさない）。
  // パスが全部完了でも、番号の抜けた章や終えた章に後から足した節で一覧に続きが残ることがあるので、受け直すかは一覧と同じ決め方にし、
  // ボードと一覧で次の一手を食い違わせない。読めなければ、全部の章を終えたときの読解の案内のままにする
  const retakeTest = pathStatus === "completed" ? await loadGrammarRetakeTest().catch(() => null) : null
  const state = determineHomeState({
    hasAdvancedTileToday: path !== null && user !== null && hasCompletedTileOnDate({ date: userStats.today, timeZone: user.timezone, units: path.units }),
    hasStarted: path ? countCompletedTiles(path.units) > 0 : userStats.totals.attempt_count > 0,
    hasStudiedToday: isTodayStudied,
    vocabularyDueCount,
  })
  const currentTile = path ? findCurrentTile(path.units, path.current_tile_key) : null
  // おすすめの 1 問は主要ボタンをボードのマスへ向けられないときだけ使うので、そのときだけ選ぶ（ほかの状態のホームの読み込みを増やさない）
  const recommendedPassage = shouldRecommendPassage({ currentTile, pathStatus })
    ? await passageApi.getRandom(EMPTY_PASSAGE_FILTER).catch(ignoreUnlessNavigation)
    : null
  const primaryAction = resolveHomePrimaryAction({
    currentTile,
    // ボードの終わりの一文と同じ判定にし、カードと一文で次の章の言い方を食い違わせない
    hasLockedTile: path !== null && hasLockedTile(path.units),
    pathStatus,
    recommendedPassageId: recommendedPassage?.id ?? null,
    retakeTest,
    state,
    vocabularyDueCount,
  })
  const resumableAttempt = inProgressAttempts ? findResumableAttempt(inProgressAttempts) : null
  const resumeNotice = resumableAttempt ? describeResumableAttempt(resumableAttempt) : null
  const cardFooter = resumeNotice && <ResumeAttemptNotice notice={resumeNotice} variant="card-footer" />
  const rescues = {
    available: userStats.streak.rescues_available,
    earnIntervalDays: userStats.streak.rescue_earn_interval_days,
    max: userStats.streak.rescues_max,
  }
  // どの活動で救済が効いても userStats に出る（文法の確認問題だけの日は活動の報酬に救済が出ない）ので、知らせは userStats から決める
  const rescuedDates = findRecentRescuedDates(userStats.streak)
  const promoEndingNotice = user && userPlan && describePromoEndingNotice(userPlan, user.timezone)
  const trialEndingNotice = user && userPlan && describeTrialEndingHomeNotice(userPlan, user.timezone)
  const lumiPose = user && shouldLumiSleep({ hasStudiedToday: isTodayStudied, hour: getHourInTimeZone(new Date(), user.timezone) }) ? "sleepy" : "idle"

  return (
    // 横の余白は変数（--page-gutter）で決め、ボードの床の光の輪が同じ幅だけはみ出して、画面の端で切れるようにする
    <main className="mx-auto max-w-6xl px-(--page-gutter) py-6 [--page-gutter:--spacing(4)] sm:py-10 sm:[--page-gutter:--spacing(6)]">
      <h1 className="sr-only">ホーム</h1>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
        {/* 1024px 未満では今日の記録を畳んでボードの上に置く。主要ボタンはボードのカードにあり、開いたときに現在地へ送るので、ファーストビューから外れない */}
        <TodayPanel
          className="lg:col-start-2 lg:row-start-1"
          hasStudiedToday={isTodayStudied}
          rescues={rescues}
          resumeNotice={resumeNotice && <ResumeAttemptNotice notice={resumeNotice} variant="panel" />}
          streakDays={userStats.streak.current}
          studyPlanSetupHref={resolveStudyPlanSetupHref(userStats.goal)}
          today={userStats.today}
          vocabularyDueCount={vocabularyDueCount}
          weeklyGoal={summarizeWeeklyGoal(userStats.goal)}
          weeklyMission={userStats.weekly_mission}
          weeklyPlan={userStats.weekly_plan}
        />
        {/* 次の 1 マスのカードの置き場所（マスの横か下か）を、この列の幅で決める */}
        <div className="@container/board-column min-w-0 lg:col-start-1 lg:row-start-1">
          {path === null && <PathBoardUnavailable footer={cardFooter} primaryAction={primaryAction} />}
          {pathStatus === "empty" && <PathBoardEmpty footer={cardFooter} primaryAction={primaryAction} />}
          {path && path.units.length > 0 && (
            <PathBoard
              cardFooter={cardFooter}
              currentTileKey={path.current_tile_key}
              isCompleted={path.is_completed}
              lumiPose={lumiPose}
              pendingCelebrationTileKeys={path.pending_celebration_tile_keys}
              primaryAction={primaryAction}
              units={path.units}
              acknowledgeAction={acknowledgePathCelebrationsAction}
            />
          )}
        </div>
        {/*
          * 読み上げと Tab の順でボードより前に来ないよう、DOM でボードの後に置く。1024px 以上は右の列の 2 行目（ボードの下の高さ）に置き、
          * 今日の記録が張り付く範囲（1 行目）を狭めない。ボードでジャンプの演出を見せる間は出さない（演出を見た後は記録されるので、次に開いたときから出る）
          */}
        {(path?.pending_celebration_tile_keys.length ?? 0) === 0 && (
          <div className={`lg:col-start-2 lg:row-start-2 ${AD_SLOT_CONTAINER_CLASS}`}>
            <AdSlot placement="home_aside" solvedPassageCount={userStats.totals.passage_count} />
          </div>
        )}
      </div>
      {/*
        * 知らせは下に張り付ける（sticky）ので、grid の外に置く。grid の中では自分の行の中でしか動けない。
        * ボードが避ける下の知らせは 1 つだけなので、重なるときは救済 → 全員 Pro の期間の終わり → 無料体験の終わり の順に 1 つを出す。
        * 救済の知らせは救済の後の数日しか出せないが、期間の終わりと体験の終わりの知らせは終わる日まで出せる。
        * 開いたまま切り替わったときに、前の知らせの閉じた状態を引き継がず、前の知らせを覚え損ねないよう、key で別の部品にする
        */}
      {rescuedDates.length > 0
        ? (
          <BottomNotice
            key={RESCUE_NOTICE_STORAGE_KEY}
            marker={<span aria-hidden className="mt-2 size-2 shrink-0 rotate-45 rounded-[1px] bg-select" />}
            message={buildRescueNoticeMessage({ available: rescues.available, recentDays: userStats.streak.recent_days, rescuedDates })}
            seenStorageKey={RESCUE_NOTICE_STORAGE_KEY}
            seenValue={rescuedDates.at(-1) ?? ""}
          />
        )
        : promoEndingNotice
          ? (
            <BottomNotice
              key={PROMO_ENDING_NOTICE_STORAGE_KEY}
              action={<ButtonLink href={buildPlanPageHref("promo_ending_notice")} size="sm" variant="secondary">プランを見る</ButtonLink>}
              message={promoEndingNotice}
              seenStorageKey={PROMO_ENDING_NOTICE_STORAGE_KEY}
              seenValue={userPlan?.ends_at ?? ""}
            />
          )
          : trialEndingNotice && (
            <BottomNotice
              key={TRIAL_ENDING_NOTICE_STORAGE_KEY}
              action={<ButtonLink href={buildPlanPageHref("trial_ending_notice")} size="sm" variant="secondary">プランを見る</ButtonLink>}
              message={trialEndingNotice}
              seenStorageKey={TRIAL_ENDING_NOTICE_STORAGE_KEY}
              seenValue={userPlan?.subscription?.trial_ends_at ?? ""}
            />
          )}
    </main>
  )
}
