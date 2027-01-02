import {
  buildNextCardEyebrow,
  buildTileAriaLabel,
  buildUnavailableTileHint,
  countCompletedTiles,
  findCurrentTile,
  findLastUnlockedTileKey,
  formatTileCaption,
  hasCompletedTileOnDate,
  hasLockedTile,
  isTileSectionEntry,
  type LearningPathTile,
  type LearningPathUnit,
  resolveLockedTileReadHref,
  resolveTileHref,
  resolveTileIcon,
} from "@/features/path/path-labels"

/**
 * 学習パスのマス（既定は受動態の基本の、現在地の読む節）を作る。overrides で項目を上書きする
 */
const buildTile = (overrides: Partial<LearningPathTile> = {}): LearningPathTile => ({
  completed_at: null,
  key: "passive-voice.basics",
  kind: "grammar_section",
  minutes: 9,
  state: "current",
  target: { section_key: "passive-voice.basics", section_type: "read", type: "grammar_section" },
  title: "受動態の基本",
  ...overrides,
})

const TEST_TILE = buildTile({
  key: "passive-voice.test",
  kind: "grammar_test",
  minutes: 10,
  target: { chapter_key: "passive-voice", type: "grammar_test" },
  title: "章末テスト：受動態",
})

/**
 * マスの並び（tiles）から受動態のユニットを作る。完了したマスの数と、ユニットを終えたかは、マスの状態から決める
 */
const buildUnit = (tiles: LearningPathTile[]): LearningPathUnit => ({
  chapter_key: "passive-voice",
  completed_tile_count: tiles.filter(tile => tile.state === "completed").length,
  description: "API の説明でよく出る受動態を読む",
  is_completed: tiles.every(tile => tile.state === "completed"),
  key: "passive-voice",
  order: 1,
  tiles,
  title: "受動態",
})

describe("buildTileAriaLabel", () => {
  describe("正常系", () => {
    it("ユニット・マスの番号・節の種類・名前・状態・時間を読み上げる", () => {
      expect(buildTileAriaLabel({ tile: buildTile(), tileIndex: 0, unitOrder: 1 })).toBe("ユニット 1 マス 1 読む節 受動態の基本 現在地 約 9 分")
      expect(buildTileAriaLabel({ tile: TEST_TILE, tileIndex: 4, unitOrder: 1 })).toBe("ユニット 1 マス 5 章末テスト 章末テスト：受動態 現在地 約 10 分")
    })

    it.each([
      ["completed", "完了"],
      ["upcoming", "未到達"],
      ["locked", "鍵"],
      ["stranded", "未完了"],
    ] as const)("解く節は解く節と読み、状態 %s は「%s」と読む", (state, label) => {
      const tile = buildTile({ state, target: { section_key: "passive-voice.practice", section_type: "practice", type: "grammar_section" }, title: "練習" })
      expect(buildTileAriaLabel({ tile, tileIndex: 3, unitOrder: 2 })).toBe(`ユニット 2 マス 4 解く節 練習 ${label} 約 9 分`)
    })
  })
})

describe("resolveTileHref", () => {
  describe("正常系", () => {
    it("節は節のページ、章末テストは章末テストの URL", () => {
      expect(resolveTileHref(buildTile())).toBe("/grammar/passive-voice/basics")
      expect(resolveTileHref(TEST_TILE)).toBe("/grammar/passive-voice/test")
    })

    it("完了したマス（復習）と取り残しのマスも開く", () => {
      expect(resolveTileHref(buildTile({ state: "completed" }))).toBe("/grammar/passive-voice/basics")
      expect(resolveTileHref(buildTile({ state: "stranded" }))).toBe("/grammar/passive-voice/basics")
    })

    it("節のキーは最初の「.」だけで章と節に切る", () => {
      const tile = buildTile({ target: { section_key: "noun-phrases.a-and-the", section_type: "read", type: "grammar_section" } })
      expect(resolveTileHref(tile)).toBe("/grammar/noun-phrases/a-and-the")
    })
  })

  describe("異常系", () => {
    it("未到達と鍵のマスは開かない", () => {
      expect(resolveTileHref(buildTile({ state: "upcoming" }))).toBeNull()
      expect(resolveTileHref(buildTile({ state: "locked" }))).toBeNull()
    })
  })
})

describe("isTileSectionEntry", () => {
  describe("正常系", () => {
    it("カードの主要ボタンがマスの節を開くなら true", () => {
      expect(isTileSectionEntry({ actionHref: "/grammar/passive-voice/basics", tile: buildTile() })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("章末テストのマスと、主要ボタンがマスと違う行き先（全部の章を終えた後の読解など）なら false", () => {
      expect(isTileSectionEntry({ actionHref: "/grammar/passive-voice/test", tile: TEST_TILE })).toBe(false)
      expect(isTileSectionEntry({ actionHref: "/passages", tile: buildTile() })).toBe(false)
    })
  })
})

describe("resolveLockedTileReadHref", () => {
  describe("正常系", () => {
    it("節の鍵のマスは節のページ、章末テストの鍵のマスは章のトップ", () => {
      expect(resolveLockedTileReadHref(buildTile({ state: "locked" }))).toBe("/grammar/passive-voice/basics")
      expect(resolveLockedTileReadHref({ ...TEST_TILE, state: "locked" })).toBe("/grammar/passive-voice")
    })
  })
})

describe("resolveTileIcon", () => {
  describe("正常系", () => {
    it("完了は ✓、ユニットの最後は完了でも reward（籠の絵を置く）", () => {
      expect(resolveTileIcon({ isLastOfUnit: false, tile: buildTile({ state: "completed" }) })).toBe("check")
      expect(resolveTileIcon({ isLastOfUnit: true, tile: TEST_TILE })).toBe("reward")
      expect(resolveTileIcon({ isLastOfUnit: true, tile: { ...TEST_TILE, state: "completed" } })).toBe("reward")
    })

    it("読む節は文法、解く節は鉛筆、章末テストは星", () => {
      expect(resolveTileIcon({ isLastOfUnit: false, tile: buildTile() })).toBe("grammar")
      expect(resolveTileIcon({ isLastOfUnit: false, tile: buildTile({ target: { section_key: "passive-voice.practice", section_type: "practice", type: "grammar_section" } }) })).toBe("practice")
      expect(resolveTileIcon({ isLastOfUnit: false, tile: TEST_TILE })).toBe("star")
    })
  })
})

describe("formatTileCaption / buildUnavailableTileHint", () => {
  describe("正常系", () => {
    it("名前と時間を中黒を使わずに並べる", () => {
      expect(formatTileCaption(buildTile())).toBe("受動態の基本（約\u00a09\u00a0分）")
    })

    it("未到達は前のマスを終えると開くことを伝える", () => {
      expect(buildUnavailableTileHint(buildTile({ state: "upcoming", title: "練習" }))).toBe("「練習」は前のマスを終えると開きます")
    })
  })
})

describe("buildNextCardEyebrow", () => {
  describe("正常系", () => {
    it("ユニットの何マス目かを出す", () => {
      expect(buildNextCardEyebrow({ isPathCompleted: false, tileCount: 5, tileIndex: 2, unitOrder: 1 })).toBe("3 / 5 マス目")
    })

    it("全部の章を終えたときは、最後の章の番号まで完了と出す", () => {
      expect(buildNextCardEyebrow({ isPathCompleted: true, tileCount: 5, tileIndex: 4, unitOrder: 6 })).toBe("6 章まで完了")
    })
  })
})

describe("findCurrentTile / findLastUnlockedTileKey / hasLockedTile / countCompletedTiles", () => {
  describe("正常系", () => {
    it("現在地のキーのマスを返す", () => {
      const tile = buildTile({ key: "passive-voice.tenses-and-modals" })
      expect(findCurrentTile([buildUnit([buildTile({ state: "completed" }), tile])], "passive-voice.tenses-and-modals")).toBe(tile)
    })

    it("最後のユニットの最後のマスのキーを返す", () => {
      expect(findLastUnlockedTileKey([buildUnit([buildTile(), TEST_TILE])])).toBe("passive-voice.test")
    })

    it("後ろのユニットが鍵なら、その前の鍵でない最後のマスのキーを返す", () => {
      const lockedUnit = buildUnit([buildTile({ key: "relative.basics", state: "locked" }), buildTile({ key: "relative.test", state: "locked" })])
      expect(findLastUnlockedTileKey([buildUnit([buildTile({ state: "completed" }), { ...TEST_TILE, state: "completed" }]), lockedUnit])).toBe("passive-voice.test")
    })

    it("鍵のマスがあるかを返す", () => {
      expect(hasLockedTile([buildUnit([buildTile()]), buildUnit([buildTile({ state: "locked" })])])).toBe(true)
      expect(hasLockedTile([buildUnit([buildTile(), TEST_TILE])])).toBe(false)
    })

    it("全部のユニットの埋まったマスを数える", () => {
      expect(countCompletedTiles([buildUnit([buildTile({ state: "completed" }), TEST_TILE]), buildUnit([buildTile({ state: "completed" })])])).toBe(2)
    })
  })

  describe("異常系", () => {
    it("全部完了（現在地が null）や、定義に無いキーは null。ユニットが無ければ null と 0", () => {
      expect(findCurrentTile([buildUnit([buildTile()])], null)).toBeNull()
      expect(findCurrentTile([buildUnit([buildTile()])], "removed.tile")).toBeNull()
      expect(findLastUnlockedTileKey([])).toBeNull()
      expect(findLastUnlockedTileKey([buildUnit([buildTile({ state: "locked" })])])).toBeNull()
      expect(countCompletedTiles([])).toBe(0)
    })
  })
})

describe("hasCompletedTileOnDate", () => {
  describe("正常系", () => {
    it("どれかのユニットに、その日に埋まったマスがあれば true、前の日に埋まったマスだけなら false", () => {
      const units = [
        buildUnit([buildTile({ completed_at: "2027-01-01T03:00:00.000Z", state: "completed" })]),
        buildUnit([buildTile({ completed_at: "2027-01-02T03:00:00.000Z", key: "relative.basics", state: "completed" }), TEST_TILE]),
      ]
      expect(hasCompletedTileOnDate({ date: "2027-01-02", timeZone: "Asia/Tokyo", units })).toBe(true)
      expect(hasCompletedTileOnDate({ date: "2027-01-02", timeZone: "Asia/Tokyo", units: units.slice(0, 1) })).toBe(false)
    })
  })

  describe("境界値", () => {
    it("日付は利用者のタイムゾーンで決める（UTC では前の日の 15 時でも、東京では次の日の 0 時）", () => {
      const units = [buildUnit([buildTile({ completed_at: "2027-01-01T15:00:00.000Z", state: "completed" })])]
      expect(hasCompletedTileOnDate({ date: "2027-01-02", timeZone: "Asia/Tokyo", units })).toBe(true)
      expect(hasCompletedTileOnDate({ date: "2027-01-02", timeZone: "UTC", units })).toBe(false)
    })
  })

  describe("異常系", () => {
    it("埋まったマスが無い・ユニットが無ければ false", () => {
      expect(hasCompletedTileOnDate({ date: "2027-01-02", timeZone: "Asia/Tokyo", units: [buildUnit([buildTile(), TEST_TILE])] })).toBe(false)
      expect(hasCompletedTileOnDate({ date: "2027-01-02", timeZone: "Asia/Tokyo", units: [] })).toBe(false)
    })
  })
})
