import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache, Suspense } from "react"

import { type GetGrammarTestResponse, getGrammarTestPathParamSchema, type GrammarChapter } from "@repo/api-schema"

import { GrammarTestRunner } from "@/components/features/grammar/GrammarTestRunner"
import { GrammarTestSkeleton } from "@/components/features/grammar/GrammarTestSkeleton"
import { GrammarTestTopBar } from "@/components/features/grammar/GrammarTestTopBar"
import { GrammarChapterLockGuidance } from "@/components/features/plan/GrammarChapterLockGuidance"
import { grammarContentApi } from "@/features/grammar/grammar-content.api"
import { grammarProgressApi } from "@/features/grammar/grammar-progress.api"
import {
  buildGrammarChapterHref,
  buildGrammarSectionHref,
  findGrammarChapter,
  findNextGrammarChapter,
  formatGrammarChapterLabel,
} from "@/features/grammar/grammar-toc"
import { getUserStats } from "@/features/learning-record/get-user-stats"
import { getUser } from "@/features/user/get-user"
import { ApiClientError } from "@/libs/api-client"
import { resolveLoadedPageTitle } from "@/libs/page-title"
import { redirectIfSessionRejected } from "@/libs/session"

type Props = {
  params: Promise<{ chapterKey: string }>
}

type TestPage = {
  chapter: GrammarChapter
  nextChapter: GrammarChapter | null
  test: GetGrammarTestResponse
}

/**
 * 章末テストの頁に要る、章と次の章と章末テストの問題を取得する。形の合わないキー・目次に無い章（下書きで隠れた章を含む）・
 * 問題が 1 問も無いテスト（受けられないので無い章と同じに扱う）は null。cache で包み、同じリクエストの中では 1 回だけ取得する
 */
const loadTestPage = cache(async (chapterKey: string): Promise<TestPage | null> => {
  if (!getGrammarTestPathParamSchema.safeParse({ chapter_key: chapterKey }).success) return null
  const catalog = await grammarContentApi.getCatalog()
  /**
   * 目次に無い章は、問題の api を呼ばずに null にする（存在しない URL の連打で api の IP の枠を使わない）
   */
  const foundChapter = findGrammarChapter(catalog, chapterKey)
  if (!foundChapter) return null
  try {
    const test = await grammarContentApi.getTest(chapterKey)
    return test.exercises.length > 0 ? { chapter: foundChapter.chapter, nextChapter: findNextGrammarChapter(catalog, chapterKey), test } : null
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) return null
    throw error
  }
})

/**
 * 章末テストの頁の題名（「第 N 章 {題} 章末テスト | 文法」）を決める。無ければ「章末テストが見つかりません」、読み込めなければ読み込めなかったことを題名にする
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { chapterKey } = await params
  return {
    title: await resolveLoadedPageTitle(loadTestPage(chapterKey), {
      buildTitle: page => `${formatGrammarChapterLabel(page.chapter)} 章末テスト | 文法`,
      notFoundTitle: "章末テストが見つかりません",
    }),
  }
}

/**
 * 自分のユーザーと章末テストの記録と XP の累計を取得し、章末テストを受ける画面（答える・採点・結果）を表示する。
 * 今のプランで問題に鍵のかかる章なら、受ける画面の代わりに、章へ戻るバーと鍵の案内を出す
 */
async function GrammarTestLoader({ page }: { page: TestPage }) {
  const { chapter, nextChapter, test } = page
  /**
   * 自分の結果が読めないと受けられないので、401 のほかの失敗はページのエラーに任せる
   */
  const [user, progress, grammarProgress, userStats] = await Promise.all([
    getUser(),
    grammarProgressApi.getTest(chapter.key).catch(redirectIfSessionRejected),
    grammarProgressApi.get().catch(redirectIfSessionRejected),
    getUserStats().catch(() => null),
  ])

  if (grammarProgress.locked_chapter_keys.includes(chapter.key)) {
    const firstSection = chapter.sections.at(0)
    return (
      <>
        <GrammarTestTopBar
          isResult
          answering={null}
          chapterHref={buildGrammarChapterHref(chapter.key)}
          exerciseCount={test.exercises.length}
          title={`${formatGrammarChapterLabel(chapter)} 章末テスト`}
        />
        <main className="mx-auto max-w-[640px] px-4 py-6">
          <GrammarChapterLockGuidance readHref={firstSection ? buildGrammarSectionHref(firstSection.key) : null} />
        </main>
      </>
    )
  }

  return (
    <GrammarTestRunner
      chapter={{ number: chapter.number, title: chapter.title }}
      chapterHref={buildGrammarChapterHref(chapter.key)}
      nextChapter={nextChapter ? { href: buildGrammarChapterHref(nextChapter.key), label: "次の章へ" } : null}
      nextChapterUp={nextChapter ? { number: nextChapter.number, title: nextChapter.title } : null}
      progress={progress}
      test={test}
      timeZone={user.timezone}
      userId={user.id}
      xpTotal={userStats?.xp.total ?? null}
    />
  )
}

/**
 * 章末テストの頁。ナビを出さずに問題を解く画面を表示し、自分の記録を読む間は章末テストの骨組みを出す。目次に無い章・問題の無いテストは 404 にする
 */
export default async function GrammarChapterTestPage({ params }: Props) {
  const { chapterKey } = await params
  const testPage = await loadTestPage(chapterKey)
  /**
   * 無い章の 404 は目次と問題（キャッシュ）だけで決め、Suspense の外で notFound() にする（loading.tsx で骨組みを先に流すと、HTTP の status が 200 のまま送られるため）
   */
  if (testPage === null) notFound()

  const { chapter, test } = testPage
  return (
    <div className="min-h-dvh bg-canvas">
      <Suspense
        fallback={(
          <GrammarTestSkeleton
            chapterHref={buildGrammarChapterHref(chapter.key)}
            chapterLabel={formatGrammarChapterLabel(chapter)}
            exerciseCount={test.exercises.length}
            minutes={test.minutes}
          />
        )}
      >
        <GrammarTestLoader page={testPage} />
      </Suspense>
    </div>
  )
}
