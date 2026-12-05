import type { Metadata } from "next"
import { cookies } from "next/headers"
import { notFound } from "next/navigation"
import { cache, Suspense } from "react"

import { type GetGrammarCatalogResponse, getGrammarSectionPathParamSchema } from "@repo/api-schema"

import { GrammarExerciseSection } from "@/components/features/grammar/GrammarExerciseSection"
import { GrammarExerciseSkeleton } from "@/components/features/grammar/GrammarExerciseSkeleton"
import { GrammarProgressToc } from "@/components/features/grammar/GrammarProgressToc"
import { GrammarSectionBody } from "@/components/features/grammar/GrammarSectionBody"
import { GrammarSectionBodySkeleton } from "@/components/features/grammar/GrammarSectionBodySkeleton"
import { GrammarSectionHeader } from "@/components/features/grammar/GrammarSectionHeader"
import { GrammarSectionNav } from "@/components/features/grammar/GrammarSectionNav"
import { GrammarToc } from "@/components/features/grammar/GrammarToc"
import { GrammarTocDrawer } from "@/components/features/grammar/GrammarTocDrawer"
import { GrammarTranslationScope } from "@/components/features/grammar/GrammarTranslationScope"
import { grammarContentApi } from "@/features/grammar/grammar-content.api"
import {
  buildGrammarSectionKey,
  findGrammarSectionPosition,
  formatGrammarSectionNumber,
  type GrammarSectionPosition,
  resolveAdjacentGrammarPages,
} from "@/features/grammar/grammar-toc"
import { GRAMMAR_TRANSLATION_COOKIE, isTranslationHiddenCookie } from "@/features/grammar/grammar-translation"
import { resolveLoadedPageTitle } from "@/libs/page-title"

type Props = {
  params: Promise<{ chapterKey: string, sectionName: string }>
}

type SectionPage = {
  catalog: GetGrammarCatalogResponse
  position: GrammarSectionPosition
}

/**
 * 目次に無い節（形の合わないキー・下書きで隠れた節を含む）は、本文の api を呼ばずに null（存在しない URL の連打で api の IP の枠を使わない）。
 * cache で包み、generateMetadata とページで 1 回の取得にする
 */
const loadSectionPage = cache(async (chapterKey: string, sectionName: string): Promise<SectionPage | null> => {
  const sectionKey = buildGrammarSectionKey(chapterKey, sectionName)
  if (!getGrammarSectionPathParamSchema.safeParse({ section_key: sectionKey }).success) return null
  const catalog = await grammarContentApi.getCatalog()
  const position = findGrammarSectionPosition(catalog, sectionKey)
  return position && { catalog, position }
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { chapterKey, sectionName } = await params
  return {
    title: await resolveLoadedPageTitle(loadSectionPage(chapterKey, sectionName), {
      buildTitle: page => `${page.position.section.title} | 文法`,
      notFoundTitle: "節が見つかりません",
    }),
  }
}

/**
 * 無い節の 404 は目次（キャッシュ）だけで決め、Suspense の外で notFound() にする。骨組みを先に流すと、HTTP の status が 200 のまま送られるため。
 * 見出し・目次・前後の節も目次から描き、本文と自分の進み（確認問題・目次の完了の印）だけを Suspense の中で取得する
 */
export default async function GrammarSectionPage({ params }: Props) {
  const { chapterKey, sectionName } = await params
  const [page, cookieStore] = await Promise.all([loadSectionPage(chapterKey, sectionName), cookies()])
  if (page === null) notFound()

  const { catalog, position } = page
  const { chapter, section } = position
  const sectionNumber = formatGrammarSectionNumber(chapter.number, section.number)
  const adjacent = resolveAdjacentGrammarPages(position)
  const toc = (
    <Suspense fallback={<GrammarToc catalog={catalog} chapter={chapter} currentKey={section.key} />}>
      <GrammarProgressToc catalog={catalog} chapter={chapter} currentKey={section.key} />
    </Suspense>
  )

  return (
    /**
     * 1024px 未満は「目次」ボタンの区画（44px）が上に張り付くので、Tab で移った要素がその裏に隠れないよう scroll-margin に足す
     */
    <div className="lg:grid lg:grid-cols-[240px_minmax(0,1fr)] max-lg:[--top-sticky-bar-h:2.75rem] sm:max-lg:**:scroll-mt-12">
      <div className="hidden border-r border-line bg-surface lg:sticky lg:top-0 lg:block lg:h-dvh lg:self-start lg:overflow-y-auto">{toc}</div>
      <div className="min-w-0">
        <div className="sticky top-(--nav-bar-h) z-20 sm:top-0 lg:hidden">
          <GrammarTocDrawer label={`${sectionNumber} / ${chapter.sections.length} ${chapter.title}`}>{toc}</GrammarTocDrawer>
        </div>
        <GrammarTranslationScope isInitiallyHidden={isTranslationHiddenCookie(cookieStore.get(GRAMMAR_TRANSLATION_COOKIE)?.value)}>
          <main className="mx-auto max-w-[720px] px-2 py-4 sm:px-6 sm:py-8">
            <article className="rounded-card bg-linear-to-b from-paper to-paper-deep px-5 py-6 text-ink shadow-[0_2px_0_var(--color-paper-edge)] sm:px-14 sm:py-12">
              <GrammarSectionHeader chapter={chapter} section={section} sectionNumber={sectionNumber} />
              <Suspense fallback={<GrammarSectionBodySkeleton />}>
                <GrammarSectionBody sectionKey={section.key} />
              </Suspense>
            </article>
            <Suspense fallback={<GrammarExerciseSkeleton />}>
              <GrammarExerciseSection position={position} />
            </Suspense>
            <GrammarSectionNav next={adjacent.next} previous={adjacent.previous} />
          </main>
        </GrammarTranslationScope>
      </div>
    </div>
  )
}
