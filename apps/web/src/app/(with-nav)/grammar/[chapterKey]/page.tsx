import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { cache, Suspense } from "react"

import { type GrammarChapter, getGrammarChapterPathParamSchema } from "@repo/api-schema"

import { GrammarChapterCover } from "@/components/features/grammar/GrammarChapterCover"
import { GrammarChapterSections } from "@/components/features/grammar/GrammarChapterSections"
import { GrammarTestCard } from "@/components/features/grammar/GrammarTestCard"
import { LeadingHyphenNowrapText } from "@/components/features/grammar/LeadingHyphenNowrapText"
import { GrammarChapterLockGuidance } from "@/components/features/plan/GrammarChapterLockGuidance"
import { ButtonLink } from "@/components/ui/Button"
import { DifficultyBadge } from "@/components/ui/DifficultyBadge"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { grammarContentApi } from "@/features/grammar/grammar-content.api"
import { GRAMMAR_LEVEL_DISPLAY } from "@/features/grammar/grammar-labels"
import { buildGrammarPageMetadata } from "@/features/grammar/grammar-metadata"
import {
  buildGrammarChapterHref,
  buildGrammarSectionHref,
  buildGrammarSectionStateMap,
  findGrammarChapter,
  findGrammarTestProgress,
  findNextGrammarChapter,
  formatGrammarChapterLabel,
  type GrammarSectionState,
  resolveGrammarChapterPrimaryAction,
} from "@/features/grammar/grammar-toc"
import { loadGrammarProgress } from "@/features/grammar/load-grammar-progress"
import { resolveLoadedPageTitle } from "@/libs/page-title"

type Props = {
  params: Promise<{ chapterKey: string }>
}

const NO_SECTION_STATES: ReadonlyMap<string, GrammarSectionState> = new Map()

/**
 * 章のトップの画面に要る、文法の目次と、その中の章とその部の難易度を取得する。形の合わないキー・目次に無い章（下書きで隠れた章を含む）は null。
 * cache で包み、同じリクエストの中では 1 回だけ取得する
 */
const loadChapterPage = cache(async (chapterKey: string) => {
  if (!getGrammarChapterPathParamSchema.safeParse({ chapter_key: chapterKey }).success) return null
  const catalog = await grammarContentApi.getCatalog()
  const foundChapter = findGrammarChapter(catalog, chapterKey)
  return foundChapter && { ...foundChapter, catalog }
})

/**
 * 章のトップの画面の題名（「第 N 章 {題} | 文法」）と、章の説明・正規の URL・SNS で共有したときの表示を決める。
 * 章が無ければ題名だけを「章が見つかりません」に、読み込めなければ読み込めなかったことにする
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { chapterKey } = await params
  const title = await resolveLoadedPageTitle(loadChapterPage(chapterKey), {
    buildTitle: page => `${formatGrammarChapterLabel(page.chapter)} | 文法`,
    notFoundTitle: "章が見つかりません",
  })
  const chapterPage = await loadChapterPage(chapterKey).catch(() => null)
  if (chapterPage === null) return { title }
  return buildGrammarPageMetadata({ description: chapterPage.chapter.description, path: buildGrammarChapterHref(chapterPage.chapter.key), title })
}

/**
 * 章のトップの主要ボタン（始める・続きから・章末テストを受ける など）と、行き先の説明を、自分の文法の進みから決めて表示する。
 * 今のプランで問題に鍵のかかる章なら、代わりに鍵の案内（解説は読めること・Pro の案内）を出す
 */
async function ChapterPrimaryAction({ chapter }: { chapter: GrammarChapter }) {
  const progress = await loadGrammarProgress()
  if (progress.locked_chapter_keys.includes(chapter.key)) {
    const firstSection = chapter.sections.at(0)
    return <GrammarChapterLockGuidance readHref={firstSection ? buildGrammarSectionHref(firstSection.key) : null} />
  }
  const primaryAction = resolveGrammarChapterPrimaryAction(chapter, progress)
  return (
    <>
      <ButtonLink isBlock href={primaryAction.href} size="lg" variant="primary">{primaryAction.label}</ButtonLink>
      <p className="mt-1 text-center text-xs text-fg-muted"><LeadingHyphenNowrapText text={primaryAction.caption} /></p>
    </>
  )
}

/**
 * 章のトップの主要ボタンと説明を読み込む間の骨組み（灰色のボタンと 1 行）を表示する
 */
function ChapterPrimaryActionSkeleton() {
  return (
    <>
      <LoadingStatus />
      <Skeleton className="mb-[6px] h-[54px] w-full" radius="control" />
      <div className="mt-1 flex h-4 items-center justify-center">
        <Skeleton className="h-3 w-56 max-w-full" />
      </div>
    </>
  )
}

/**
 * 章の節の目次（自分の節の状態付き）と、章末テストのカード（自分の記録と、今のプランで鍵がかかるか付き）を表示する
 */
async function ChapterSectionsWithProgress({ chapter }: { chapter: GrammarChapter }) {
  const progress = await loadGrammarProgress()
  return (
    <>
      <GrammarChapterSections chapter={chapter} sectionStates={buildGrammarSectionStateMap(progress)} />
      {/* 鍵の章では上の主要ボタンの場所の鍵の案内が upsell_impression を送るので、章末テストのカードの「Pro プランを見る」は押したことだけを送る */}
      <GrammarTestCard chapter={chapter} isLocked={progress.locked_chapter_keys.includes(chapter.key)} test={findGrammarTestProgress(progress, chapter.key)} />
    </>
  )
}

/**
 * 文法の章のトップの画面。パンくずと難易度、章の扉、主要ボタン、この章で身に付くこと、節の目次と章末テストのカード、次の章へのリンクを表示する。
 * 目次に無い章は 404 にする
 */
export default async function GrammarChapterPage({ params }: Props) {
  const { chapterKey } = await params
  const chapterPage = await loadChapterPage(chapterKey)
  // 無い章の 404 は目次（キャッシュ）だけで決め、Suspense の外で notFound() にする（骨組みを先に流すと、HTTP の status が 200 のまま送られるため）
  if (chapterPage === null) notFound()

  const { catalog, chapter, level } = chapterPage
  const nextChapter = findNextGrammarChapter(catalog, chapter.key)

  // 扉・身に付くこと・節の目次は目次から描き、自分の記録で変わる主要ボタン・節の状態・章末テストの記録だけを Suspense の中で読む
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
      {/* flex の子にして、インラインのボタンの下に行の余白が付かないようにする（骨組みの箱と高さをそろえる） */}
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
              <span className="min-w-0"><LeadingHyphenNowrapText text={goal} /></span>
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
            次の章 <LeadingHyphenNowrapText text={formatGrammarChapterLabel(nextChapter)} />
            <span aria-hidden>→</span>
          </Link>
        </div>
      )}
    </main>
  )
}
