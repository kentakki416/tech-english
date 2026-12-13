import { render, screen } from "@testing-library/react"
import type { ComponentType } from "react"

import HomeLoading from "@/app/(with-nav)/(home)/loading"
import PassagesLoading from "@/app/(with-nav)/passages/(list)/loading"
import PassageStartLoading from "@/app/(with-nav)/passages/[id]/loading"
import RandomPassageLoading from "@/app/(with-nav)/passages/random/loading"
import ProgressLoading from "@/app/(with-nav)/progress/(overview)/loading"
import HistoryLoading from "@/app/(with-nav)/progress/history/loading"
import VocabularyLoading from "@/app/(with-nav)/vocabulary/loading"
import VocabularyWordsLoading from "@/app/(with-nav)/vocabulary/words/loading"
import ResultLoading from "@/app/attempts/[id]/result/loading"
import VocabularySessionLoading from "@/app/vocabulary/session/loading"

const SCREENS_WITH_LUMI: [string, ComponentType][] = [
  ["ホーム", HomeLoading],
  ["読解の一覧", PassagesLoading],
  ["結果", ResultLoading],
  ["単語帳", VocabularyLoading],
  ["単語の一覧", VocabularyWordsLoading],
  ["進捗", ProgressLoading],
  ["学習履歴", HistoryLoading],
]

const SCREENS_WITHOUT_LUMI: [string, ComponentType][] = [
  ["開始確認", PassageStartLoading],
  ["続きからの行き先", RandomPassageLoading],
  ["単語帳の 1 回分", VocabularySessionLoading],
]

const LOADING_SCREENS = [...SCREENS_WITH_LUMI, ...SCREENS_WITHOUT_LUMI]

describe("loading.tsx の骨組み", () => {
  describe("正常系", () => {
    it.each(LOADING_SCREENS)("%s は、最初は読み込み中であることを 1 回だけ読み上げる", (_, Loading) => {
      render(<Loading />)

      expect(screen.getAllByRole("status").map(status => status.textContent).filter(text => text !== "")).toEqual(["読み込んでいます"])
    })

    it.each(LOADING_SCREENS)("%s は、1 秒から重ねる待ちの表示と、10 秒で出る「もう一度読み込む」を置く", (_, Loading) => {
      const { container } = render(<Loading />)

      expect(container.querySelector(".loading-wait")).not.toBeNull()
      expect(screen.getAllByText("もう一度読み込む").length).toBeGreaterThan(0)
    })

    it.each(SCREENS_WITH_LUMI)("%s は、待ちの表示にルミ（fly）を出す", (_, Loading) => {
      const { container } = render(<Loading />)

      expect(container.querySelector("img[src='/characters/lumi/lumi-fly-motion.svg']")).not.toBeNull()
    })

    it.each(SCREENS_WITHOUT_LUMI)("%s は、キャラクターを出さない画面なので、待ちの表示にルミを出さない", (_, Loading) => {
      const { container } = render(<Loading />)

      expect(container.querySelector("img")).toBeNull()
    })

    /**
     * jsdom は :has() のスタイルを計算しないので、フッターが消えることではなく、AppShell が見る印を確かめる
     */
    it.each(LOADING_SCREENS)("%s は、読み込む間は法務のフッターを隠す印を付ける", (_, Loading) => {
      const { container } = render(<Loading />)

      expect(container.querySelector("[data-hides-legal-footer]")).not.toBeNull()
    })
  })
})
