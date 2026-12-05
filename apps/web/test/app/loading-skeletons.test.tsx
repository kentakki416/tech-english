import { render, screen } from "@testing-library/react"
import type { ComponentType } from "react"

import HomeLoading from "@/app/(with-nav)/(home)/loading"
import PassagesLoading from "@/app/(with-nav)/passages/(list)/loading"
import PassageStartLoading from "@/app/(with-nav)/passages/[id]/loading"
import RandomPassageLoading from "@/app/(with-nav)/passages/random/loading"
import ProgressLoading from "@/app/(with-nav)/progress/(overview)/loading"
import HistoryLoading from "@/app/(with-nav)/progress/history/loading"
import VocabularyLoading from "@/app/(with-nav)/vocabulary/loading"
import ResultLoading from "@/app/attempts/[id]/result/loading"

const LOADING_SCREENS: [string, ComponentType][] = [
  ["ホーム", HomeLoading],
  ["読解の一覧", PassagesLoading],
  ["開始確認", PassageStartLoading],
  ["続きからの行き先", RandomPassageLoading],
  ["結果", ResultLoading],
  ["単語帳", VocabularyLoading],
  ["進捗", ProgressLoading],
  ["学習履歴", HistoryLoading],
]

describe("loading.tsx の骨組み", () => {
  describe("正常系", () => {
    it.each(LOADING_SCREENS)("%s は読み込み中であることを 1 回だけ読み上げ、ほかの文字を出さない", (_, Loading) => {
      const { container } = render(<Loading />)

      expect(screen.getAllByRole("status")).toHaveLength(1)
      expect(screen.getByRole("status").textContent).toBe("読み込んでいます")
      expect(container.textContent).toBe("読み込んでいます")
    })
  })
})
