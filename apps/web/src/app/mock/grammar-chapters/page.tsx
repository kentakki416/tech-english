import type { Metadata } from "next"

import { GrammarChapterCard } from "@/components/features/grammar/GrammarChapterCard"
import type { GrammarChapterCardValue } from "@/features/grammar/grammar-toc"

export const metadata: Metadata = {
  title: "文法の章のカード",
}

const BASE_CARD = {
  description: "`is called` / `is deprecated` / `was rejected`。する側を書かず、される側を主語にする文",
  isLocked: false,
  isOnlyTestRemaining: false,
  isTestPassed: false,
  kindCounts: "読む節 3 / 解く節 1",
  level: "basic",
  minutesText: "約 38 分 + テスト 10 分",
  retakeTest: null,
  sectionCount: 4,
  topSources: ["docs", "error_message"],
} as const satisfies Partial<GrammarChapterCardValue>

const CARDS: GrammarChapterCardValue[] = [
  { ...BASE_CARD, completedSectionCount: 0, href: "#", key: "not-started", number: 1, state: "not_started", title: "文の骨組みを見つける", topSources: ["api_reference", "docs"] },
  { ...BASE_CARD, completedSectionCount: 2, href: "#", key: "in-progress", number: 6, state: "in_progress", title: "受動態" },
  { ...BASE_CARD, completedSectionCount: 4, href: "#", isOnlyTestRemaining: true, key: "test-remaining", number: 6, state: "in_progress", title: "受動態" },
  { ...BASE_CARD, completedSectionCount: 4, href: "#", isTestPassed: true, key: "completed", number: 7, state: "completed", title: "前置詞の地図", topSources: ["code_review", "commit_message"] },
  {
    ...BASE_CARD,
    completedSectionCount: 4,
    href: "#",
    key: "retake",
    number: 6,
    retakeTest: { bestScore: "最高 3 / 9", chapterLabel: "第 6 章 受動態", chapterNumber: 6, href: "#", minutes: 10 },
    state: "completed",
    title: "受動態",
  },
  {
    ...BASE_CARD,
    completedSectionCount: 0,
    description: "`the request sent by the client` のように、名詞の後ろから説明する分詞を読む",
    href: "#",
    isLocked: true,
    key: "pro",
    kindCounts: "読む節 3 / 解く節 1",
    level: "intermediate",
    number: 9,
    state: "not_started",
    title: "後ろから説明する分詞",
    topSources: ["changelog", "log"],
  },
]

/**
 * 文法の章のカードの見本の画面。未着手・途中・章末テストが残る途中・完了・合格の印がまだの完了・Pro のカードを並べて表示する
 */
export default function GrammarChaptersMockPage() {
  return (
    <main className="mx-auto max-w-[1120px] px-4 py-10 sm:px-6">
      <h1 className="text-xl font-semibold text-fg">文法の章のカード（未着手・途中・章末テストが残る途中・完了・合格の印がまだの完了・PRO）</h1>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {CARDS.map(card => <li key={card.key}><GrammarChapterCard chapter={card} /></li>)}
      </ul>
    </main>
  )
}
