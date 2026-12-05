import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { cache, Suspense } from "react"

import { type GrammarChapter, getGrammarChapterPathParamSchema } from "@repo/api-schema"

import { GrammarChapterCover } from "@/components/features/grammar/GrammarChapterCover"
import { GrammarChapterSections } from "@/components/features/grammar/GrammarChapterSections"
import { GrammarTestCard } from "@/components/features/grammar/GrammarTestCard"
import { ButtonLink } from "@/components/ui/Button"
import { DifficultyBadge } from "@/components/ui/DifficultyBadge"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { grammarContentApi } from "@/features/grammar/grammar-content.api"
import { GRAMMAR_LEVEL_DISPLAY } from "@/features/grammar/grammar-labels"
import { grammarProgressApi } from "@/features/grammar/grammar-progress.api"
import {
  buildGrammarChapterHref,
  buildGrammarSectionStateMap,
  findGrammarChapter,
  findGrammarTestProgress,
  findNextGrammarChapter,
  formatGrammarChapterLabel,
  type GrammarSectionState,
  resolveGrammarChapterPrimaryAction,
} from "@/features/grammar/grammar-toc"
import { resolveLoadedPageTitle } from "@/libs/page-title"
import { redirectIfSessionRejected } from "@/libs/session"

type Props = {
  params: Promise<{ chapterKey: string }>
}

const NO_SECTION_STATES: ReadonlyMap<string, GrammarSectionState> = new Map()

/**
 * 形の合わないキー・目次に無い章（下書きで隠れた章を含む）は null。cache で包み、generateMetadata とページで 1 回の取得にする
 */
const loadChapterPage = cache(async (chapterKey: string) => {
  if (!getGrammarChapterPathParamSchema.safeParse({ chapter_key: chapterKey }).success) return null
  const catalog = await grammarContentApi.getCatalog()
  const found = findGrammarChapter(catalog, chapterKey)
  return found && { ...found, catalog }
})

/**
 * 主要ボタンと節の目次の 2 か所の Suspense から読むので、cache で 1 回の取得にする
 */
const loadProgress = cache(async () => grammarProgressApi.get().catch(redirectIfSessionRejected))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { chapterKey } = await params
  return {
    title: await resolveLoadedPageTitle(loadChapterPage(chapterKey), {
      buildTitle: page => `${formatGrammarChapterLabel(page.chapter)} | 文法`,
      notFoundTitle: "章が見つかりません",
    }),
  }
}

async function ChapterPrimaryAction({ chapter }: { chapter: GrammarChapter }) {
  const action = resolveGrammarChapterPrimaryAction(chapter, await loadProgress())
  return (
    <>
      <ButtonLink isBlock href={action.href} size="lg" variant="primary">{action.label}</ButtonLink>
      <p className="mt-1 text-center text-xs text-fg-muted">{action.caption}</p>
    </>
  )
}

function ChapterPrimaryActionSkeleton() {
  return (
    <>
      <LoadingStatus />
      <Skeleton className="mb-[5px] h-[54px] w-full" radius="control" />
      <div className="mt-1 flex h-4 items-center justify-center">
        <Skeleton className="h-3 w-56 max-w-full" />
      </div>
    </>
  )
}

async function ChapterSectionsWithProgress({ chapter }: { chapter: GrammarChapter }) {
  const progress = await loadProgress()
  return (
    <>
      <GrammarChapterSections chapter={chapter} sectionStates={buildGrammarSectionStateMap(progress)} />
      <GrammarTestCard chapter={chapter} test={findGrammarTestProgress(progress, chapter.key)} />
    </>
  )
}

/**
 * 無い章の 404 は目次（キャッシュ）だけで決め、Suspense の外で notFound() にする（骨組みを先に流すと、HTTP の status が 200 のまま送られるため）。
 * 扉・身に付くこと・節の目次は目次から描き、自分の記録で変わる主要ボタン・節の状態・章末テストの記録だけを Suspense の中で読む
 */
export default async function GrammarChapterPage({ params }: Props) {
  const { chapterKey } = await params
  const page = await loadChapterPage(chapterKey)
  if (page === null) notFound()

  const { catalog, chapter, level } = page
  const nextChapter = findNextGrammarChapter(catalog, chapter.key)

  return (
    <main className="mx-auto max-w-[720px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex items-center justify-between gap-3">
        <nav aria-label="パンくず" className="text-sm text-fg-muted">
          <Link className={`rounded-sm hover:text-fg hover:underline ${TAP_TARGET_CLASS} ${FOCUS_RING_CLASS}`} href="/grammar">文法</Link>
          <span aria-hidden className="mx-2">›</span>
          <span aria-current="page">第 {chapter.number} 章</span>
        </nav>
        <DifficultyBadge label={GRAMMAR_LEVEL_DISPLAY[level].label} level={GRAMMAR_LEVEL_DISPLAY[level].level} />
      </div>
      <div className="mt-3">
        <GrammarChapterCover chapter={chapter} />
      </div>
      {/**
        * flex の子にして、インラインのボタンの下に行の余白が付かないようにする（骨組みの箱と高さをそろえる）
        */}
      <div className="mt-6 flex flex-col">
        <Suspense fallback={<ChapterPrimaryActionSkeleton />}>
          <ChapterPrimaryAction chapter={chapter} />
        </Suspense>
      </div>
      <section aria-labelledby="grammar-goals-heading" className="mt-10">
        <h2 className="text-xl font-bold text-fg" id="grammar-goals-heading">この章で身に付くこと</h2>
        <ul className="mt-3 space-y-2">
          {chapter.goals_ja.map(goal => (
            <li key={goal} className="flex gap-2.5 text-[15px] leading-[1.8] text-fg">
              <span aria-hidden className="font-bold text-primary">✓</span>
              <span className="min-w-0">{goal}</span>
            </li>
          ))}
        </ul>
      </section>
      <Suspense
        fallback={(
          <>
            <GrammarChapterSections chapter={chapter} sectionStates={NO_SECTION_STATES} />
            <GrammarTestCard isLoading chapter={chapter} test={null} />
          </>
        )}
      >
        <ChapterSectionsWithProgress chapter={chapter} />
      </Suspense>
      {nextChapter && (
        <div className="mt-10 flex justify-end">
          <Link className={`flex min-h-11 items-center gap-2 rounded-control px-2 text-sm text-fg-muted hover:text-fg ${FOCUS_RING_CLASS}`} href={buildGrammarChapterHref(nextChapter.key)}>
            次の章 {formatGrammarChapterLabel(nextChapter)}
            <span aria-hidden>→</span>
          </Link>
        </div>
      )}
    </main>
  )
}
