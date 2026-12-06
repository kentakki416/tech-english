import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache, Suspense } from "react"

import { type GetGrammarTestResponse, getGrammarTestPathParamSchema, type GrammarChapter } from "@repo/api-schema"

import { GrammarTestRunner } from "@/components/features/grammar/GrammarTestRunner"
import { GrammarTestSkeleton } from "@/components/features/grammar/GrammarTestSkeleton"
import { grammarContentApi } from "@/features/grammar/grammar-content.api"
import { grammarProgressApi } from "@/features/grammar/grammar-progress.api"
import { buildGrammarChapterHref, findGrammarChapter, findNextGrammarChapter, formatGrammarChapterLabel } from "@/features/grammar/grammar-toc"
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
 * 形の合わないキー・目次に無い章（下書きで隠れた章を含む）は、問題の api を呼ばずに null（存在しない URL の連打で api の IP の枠を使わない）。
 * 問題が 1 問も無いテストは受けられないので、無い章と同じに扱う。cache で包み、generateMetadata とページで 1 回の取得にする
 */
const loadTestPage = cache(async (chapterKey: string): Promise<TestPage | null> => {
  if (!getGrammarTestPathParamSchema.safeParse({ chapter_key: chapterKey }).success) return null
  const catalog = await grammarContentApi.getCatalog()
  const found = findGrammarChapter(catalog, chapterKey)
  if (!found) return null
  try {
    const test = await grammarContentApi.getTest(chapterKey)
    return test.exercises.length > 0 ? { chapter: found.chapter, nextChapter: findNextGrammarChapter(catalog, chapterKey), test } : null
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) return null
    throw error
  }
})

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
 * 自分の結果が読めないと受けられないので、401 のほかの失敗はページのエラーに任せる
 */
async function GrammarTestLoader({ page }: { page: TestPage }) {
  const { chapter, nextChapter, test } = page
  const [user, progress, stats] = await Promise.all([
    getUser(),
    grammarProgressApi.getTest(chapter.key).catch(redirectIfSessionRejected),
    getUserStats().catch(() => null),
  ])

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
      xpTotal={stats?.xp.total ?? null}
    />
  )
}

/**
 * ナビを出さない画面（問題を解くだけ）。無い章の 404 は目次と問題（キャッシュ）だけで決め、Suspense の外で notFound() にする
 * （loading.tsx で骨組みを先に流すと、HTTP の status が 200 のまま送られるため）。自分の結果だけを Suspense の中で読む
 */
export default async function GrammarChapterTestPage({ params }: Props) {
  const { chapterKey } = await params
  const page = await loadTestPage(chapterKey)
  if (page === null) notFound()

  const { chapter, test } = page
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
        <GrammarTestLoader page={page} />
      </Suspense>
    </div>
  )
}
