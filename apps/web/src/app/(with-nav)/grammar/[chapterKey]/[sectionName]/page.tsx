import type { Metadata } from "next"
import { cookies } from "next/headers"
import { notFound } from "next/navigation"
import { cache, Suspense, ViewTransition } from "react"

import { type GetGrammarCatalogResponse, getGrammarSectionPathParamSchema } from "@repo/api-schema"

import { GrammarExerciseLoader } from "@/components/features/grammar/GrammarExerciseLoader"
import { GrammarExerciseSkeleton } from "@/components/features/grammar/GrammarExerciseSkeleton"
import { GrammarProgressToc } from "@/components/features/grammar/GrammarProgressToc"
import { GrammarSectionAdSlot } from "@/components/features/grammar/GrammarSectionAdSlot"
import { GrammarSectionBody } from "@/components/features/grammar/GrammarSectionBody"
import { GrammarSectionBodySkeleton } from "@/components/features/grammar/GrammarSectionBodySkeleton"
import { GrammarSectionHeader } from "@/components/features/grammar/GrammarSectionHeader"
import { GrammarSectionNav } from "@/components/features/grammar/GrammarSectionNav"
import { GrammarSolvingScope } from "@/components/features/grammar/GrammarSolvingScope"
import { GrammarToc } from "@/components/features/grammar/GrammarToc"
import { GrammarTocDrawer } from "@/components/features/grammar/GrammarTocDrawer"
import { GrammarTranslationScope } from "@/components/features/grammar/GrammarTranslationScope"
import { grammarContentApi } from "@/features/grammar/grammar-content.api"
import { buildGrammarPageMetadata } from "@/features/grammar/grammar-metadata"
import {
  buildGrammarSectionHref,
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
 * 節の画面に要る、文法の目次とその中の節の位置を取得する。形の合わないキー・目次に無い節（下書きで隠れた節を含む）は null。
 * cache で包み、同じリクエストの中では 1 回だけ取得する
 */
const loadSectionPage = cache(async (chapterKey: string, sectionName: string): Promise<SectionPage | null> => {
  const sectionKey = buildGrammarSectionKey(chapterKey, sectionName)
  if (!getGrammarSectionPathParamSchema.safeParse({ section_key: sectionKey }).success) return null
  const catalog = await grammarContentApi.getCatalog()
  // 目次に無い節は、本文の api を呼ばずに null にする（存在しない URL の連打で api の IP の枠を使わない）
  const position = findGrammarSectionPosition(catalog, sectionKey)
  return position && { catalog, position }
})

/**
 * 節の画面の題名（「{節の題} | 文法」）と、節の要約・正規の URL・SNS で共有したときの表示を決める。
 * 節が無ければ題名だけを「節が見つかりません」に、読み込めなければ読み込めなかったことにする
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { chapterKey, sectionName } = await params
  const title = await resolveLoadedPageTitle(loadSectionPage(chapterKey, sectionName), {
    buildTitle: page => `${page.position.section.title} | 文法`,
    notFoundTitle: "節が見つかりません",
  })
  const sectionPage = await loadSectionPage(chapterKey, sectionName).catch(() => null)
  if (sectionPage === null) return { title }
  const { section } = sectionPage.position
  return buildGrammarPageMetadata({ description: section.summary, path: buildGrammarSectionHref(section.key), title })
}

/**
 * 文法の節の画面。見出し・章の目次（1024px 未満は「目次」ボタンで開く引き出し）・本文・確認問題・前後の節へのリンクを表示し、
 * 和訳を隠しているかを cookie から引き継ぐ。目次に無い節は 404 にする
 */
export default async function GrammarSectionPage({ params }: Props) {
  const { chapterKey, sectionName } = await params
  const [sectionPage, cookieStore] = await Promise.all([loadSectionPage(chapterKey, sectionName), cookies()])
  // 無い節の 404 は目次（キャッシュ）だけで決め、Suspense の外で notFound() にする。骨組みを先に流すと、HTTP の status が 200 のまま送られるため
  if (sectionPage === null) notFound()

  const { catalog, position } = sectionPage
  const { chapter, section } = position
  const sectionNumber = formatGrammarSectionNumber(chapter.number, section.number)
  const adjacentPages = resolveAdjacentGrammarPages(position)
  // 見出し・目次・前後の節も目次から描き、本文と自分の進み（確認問題・目次の完了の印）だけを Suspense の中で取得する
  const toc = (
    <Suspense fallback={<GrammarToc catalog={catalog} chapter={chapter} currentKey={section.key} />}>
      <GrammarProgressToc catalog={catalog} chapter={chapter} currentKey={section.key} />
    </Suspense>
  )

  return (
    // 節へ移ったときに頁の切り替えの動き（View Transitions）を始める。ホームの次の 1 マスのカードから入ったときは、カードが見出しの区画へ広がる（globals.css）。
    // 頁は名前で写さず（default="none"）、頁全体は根の写しで動かす
    <ViewTransition default="none">
      {/* 1024px 未満は「目次」ボタンの区画（44px）が上に張り付くので、Tab で移った要素がその裏に隠れないよう scroll-margin に足す */}
      <div className="lg:grid lg:grid-cols-[240px_minmax(0,1fr)] max-lg:[--top-sticky-bar-h:2.75rem] sm:max-lg:**:scroll-mt-12">
        <div className="hidden border-r border-line bg-surface lg:sticky lg:top-0 lg:block lg:h-dvh lg:self-start lg:overflow-y-auto">{toc}</div>
        <div className="min-w-0">
          <div className="sticky top-(--nav-bar-h) z-20 sm:top-0 lg:hidden">
            <GrammarTocDrawer label={`${sectionNumber} / ${chapter.sections.length} ${chapter.title}`}>{toc}</GrammarTocDrawer>
          </div>
          <GrammarTranslationScope isInitiallyHidden={isTranslationHiddenCookie(cookieStore.get(GRAMMAR_TRANSLATION_COOKIE)?.value)}>
            <GrammarSolvingScope>
              <main className="mx-auto max-w-[720px] px-2 py-4 sm:px-6 sm:py-8">
                <article className="rounded-card bg-linear-to-b from-paper to-paper-deep px-5 py-6 text-ink shadow-[0_2px_0_var(--color-paper-edge)] sm:px-14 sm:py-12">
                  <GrammarSectionHeader chapter={chapter} section={section} sectionNumber={sectionNumber} />
                  <Suspense fallback={<GrammarSectionBodySkeleton />}>
                    <GrammarSectionBody sectionKey={section.key} />
                  </Suspense>
                </article>
                <Suspense fallback={<GrammarExerciseSkeleton />}>
                  <GrammarExerciseLoader position={position} />
                </Suspense>
                <GrammarSectionNav next={adjacentPages.next} previous={adjacentPages.previous} />
                {/* 鍵の章かは自分の進みで決まるので、本文と確認問題と同じく骨組みの後に流す。枠は画面の末尾なので、後から出ても上の要素はずれない */}
                <Suspense fallback={null}>
                  <GrammarSectionAdSlot chapterKey={chapter.key} sectionKey={section.key} />
                </Suspense>
              </main>
            </GrammarSolvingScope>
          </GrammarTranslationScope>
        </div>
      </div>
    </ViewTransition>
  )
}
