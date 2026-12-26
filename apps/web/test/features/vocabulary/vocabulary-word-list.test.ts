import {
  buildVocabularyWordListPath,
  buildVocabularyWordsSearchParams,
  countVocabularyWordsByStatus,
  describeEmptyVocabularyWordList,
  describeVocabularyWordStage,
  parseVocabularyWordSearchQuery,
  parseVocabularyWordStatus,
  pickDefaultVocabularyWordStatus,
} from "@/features/vocabulary/vocabulary-word-list"

describe("countVocabularyWordsByStatus", () => {
  describe("正常系", () => {
    it("単語帳のトップの数を、まだ出ていない・復習中・定着した単語 の語数にする", () => {
      expect(countVocabularyWordsByStatus({ learning_count: 12, mastered_count: 3, new_count: 297 })).toEqual({ learning: 12, mastered: 3, new: 297 })
    })
  })
})

describe("pickDefaultVocabularyWordStatus", () => {
  describe("正常系", () => {
    it("復習中の単語があれば、ほかの区分に単語があっても復習中を開く", () => {
      expect(pickDefaultVocabularyWordStatus({ learning: 1, mastered: 5, new: 300 })).toBe("learning")
    })

    it("復習中が 0 語なら、まだ出ていない単語を開く", () => {
      expect(pickDefaultVocabularyWordStatus({ learning: 0, mastered: 5, new: 300 })).toBe("new")
    })

    it("定着した単語しか無ければ、定着した単語を開く", () => {
      expect(pickDefaultVocabularyWordStatus({ learning: 0, mastered: 5, new: 0 })).toBe("mastered")
    })
  })

  describe("異常系", () => {
    it("どの区分も 0 語なら、まだ出ていない単語（増やし方の案内）を開く", () => {
      expect(pickDefaultVocabularyWordStatus({ learning: 0, mastered: 0, new: 0 })).toBe("new")
    })
  })
})

describe("parseVocabularyWordStatus", () => {
  describe("正常系", () => {
    it.each(["new", "learning", "mastered"] as const)("%s はその区分", (status) => {
      expect(parseVocabularyWordStatus(status)).toBe(status)
    })

    it("同じ名前のクエリが複数あれば最初の値を見る", () => {
      expect(parseVocabularyWordStatus(["mastered", "new"])).toBe("mastered")
    })
  })

  describe("異常系", () => {
    it.each([
      ["無い", undefined],
      ["区分に無い値", "all"],
      ["空", ""],
    ])("%s なら null", (_, value) => {
      expect(parseVocabularyWordStatus(value)).toBeNull()
    })
  })
})

describe("parseVocabularyWordSearchQuery", () => {
  describe("正常系", () => {
    it("前後の空白を除いた探す文字にする（大文字小文字はそのまま）", () => {
      expect(parseVocabularyWordSearchQuery("  Dep ")).toBe("Dep")
    })

    it("同じ名前のクエリが複数あれば最初の値を見る", () => {
      expect(parseVocabularyWordSearchQuery(["opt", "dep"])).toBe("opt")
    })
  })

  describe("異常系", () => {
    it.each([
      ["無い", undefined],
      ["空", ""],
      ["空白だけ", "   "],
      ["201 文字", "a".repeat(201)],
    ])("%s なら null", (_, value) => {
      expect(parseVocabularyWordSearchQuery(value)).toBeNull()
    })
  })
})

describe("buildVocabularyWordsSearchParams", () => {
  describe("正常系", () => {
    it("cursor と探す文字が無ければ区分だけを付ける", () => {
      expect(buildVocabularyWordsSearchParams({ status: "learning" }).toString()).toBe("status=learning")
    })

    it("探す文字を区分と cursor と一緒に、空白と記号を符号化して付ける", () => {
      const params = buildVocabularyWordsSearchParams({ cursor: "opt out of", q: "opt #", status: "new" })

      expect(params.toString()).toBe("status=new&q=opt+%23&cursor=opt+out+of")
      expect(new URLSearchParams(params.toString()).get("q")).toBe("opt #")
    })

    it("cursor の見出し語の空白と記号を符号化し、元の見出し語に戻せる", () => {
      const params = buildVocabularyWordsSearchParams({ cursor: "as is & so on #1", status: "new" })

      expect(params.toString()).toBe("status=new&cursor=as+is+%26+so+on+%231")
      expect(new URLSearchParams(params.toString()).get("cursor")).toBe("as is & so on #1")
    })
  })
})

describe("buildVocabularyWordListPath", () => {
  describe("正常系", () => {
    it("区分を付けた単語の一覧の頁の URL", () => {
      expect(buildVocabularyWordListPath("mastered")).toBe("/vocabulary/words?status=mastered")
    })

    it("探す文字があれば、区分と一緒に付ける", () => {
      expect(buildVocabularyWordListPath("new", "dep")).toBe("/vocabulary/words?status=new&q=dep")
    })
  })
})

describe("describeVocabularyWordStage", () => {
  describe("正常系", () => {
    it("まだ出ていない単語は、棒を塗らずに「これから」", () => {
      expect(describeVocabularyWordStage(null)).toEqual({ filledCount: 0, label: "これから", totalCount: 4 })
    })

    it.each([
      [0, "段階 0/4"],
      [1, "段階 1/4"],
      [3, "段階 3/4"],
    ])("復習中の段階 %i は、段階の数だけ塗って「%s」", (stage, label) => {
      expect(describeVocabularyWordStage(stage)).toEqual({ filledCount: stage, label, totalCount: 4 })
    })

    it("定着した単語（段階 4）は、全部の棒を塗って「定着」", () => {
      expect(describeVocabularyWordStage(4)).toEqual({ filledCount: 4, label: "定着", totalCount: 4 })
    })
  })
})

describe("describeEmptyVocabularyWordList", () => {
  describe("正常系", () => {
    it("まだ出ていない単語が無ければ、問題を解いて単語を増やす案内", () => {
      expect(describeEmptyVocabularyWordList("new")).toEqual({
        actionHref: "/passages",
        actionLabel: "読解の一覧へ",
        body: "問題を解くと、読んだ本文の単語と調べた単語がここに並びます。",
        title: "まだ出ていない単語はありません",
      })
    })

    it("復習中の単語が無ければ、単語帳でカードに答える案内", () => {
      expect(describeEmptyVocabularyWordList("learning")).toEqual({
        actionHref: "/vocabulary",
        actionLabel: "単語帳へ",
        body: "単語帳でカードに答えると、覚えている途中の単語がここに並びます。",
        title: "復習中の単語はありません",
      })
    })

    it("定着した単語が無ければ、30 日後の復習まで続ける案内", () => {
      expect(describeEmptyVocabularyWordList("mastered")).toEqual({
        actionHref: "/vocabulary",
        actionLabel: "単語帳へ",
        body: "30 日後の復習でも「覚えた」を付けた単語が、ここに並びます。",
        title: "定着した単語はまだありません",
      })
    })

    it("探して見つからなければ、区分によらず探し方の案内と、同じ区分のまま探すのをやめるリンク", () => {
      expect(describeEmptyVocabularyWordList("learning", "xyz")).toEqual({
        actionHref: "/vocabulary/words?status=learning",
        actionLabel: "探すのをやめる",
        body: "綴りの始まりで探します。文字を減らすか、ほかの区分も見てください。",
        title: "「xyz」で始まる単語はありません",
      })
    })
  })
})
