import {
  applyInstantTiles,
  applyJumpStep,
  buildCelebrationAnnouncement,
  buildSettledDisplay,
  chunkTileKeys,
  countDisplayedCompletedTiles,
  hasUnitCompletion,
  planJumpSequence,
  resolveCageState,
  resolveDisplayedTileState,
  rewindPendingTiles,
} from "@/features/path/jump-sequence"
import type { LearningPathTile, LearningPathUnit } from "@/features/path/path-labels"

const SECTION_NAMES = ["basics", "tenses-and-modals", "by-and-phrases", "practice"]

const TILE_KEYS = [...SECTION_NAMES.map(name => `passive-voice.${name}`), "passive-voice.test"]

const TILE_TITLES = ["受動態の基本", "時制と助動詞の受動態", "by と決まった言い回し", "練習", "章末テスト"]

/**
 * マスのキーから、マスの行き先（章末テストか、読む節・解く節）を作る
 */
const buildTarget = (key: string): LearningPathTile["target"] => {
  if (key === "passive-voice.test") return { chapter_key: "passive-voice", type: "grammar_test" }
  return { section_key: key, section_type: key.endsWith(".practice") ? "practice" : "read", type: "grammar_section" }
}

/**
 * 受動態のユニット（5 マス）を、先頭から completedCount マスを完了、その次のマスを現在地にして作る
 */
const buildUnit = (completedCount: number): LearningPathUnit => ({
  chapter_key: "passive-voice",
  completed_tile_count: completedCount,
  description: "API の説明でよく出る受動態を読む",
  is_completed: completedCount === TILE_KEYS.length,
  key: "passive-voice",
  order: 1,
  tiles: TILE_KEYS.map((key, index): LearningPathTile => ({
    completed_at: index < completedCount ? "2026-12-04T09:00:00.000Z" : null,
    key,
    kind: key === "passive-voice.test" ? "grammar_test" : "grammar_section",
    minutes: 9,
    state: index < completedCount ? "completed" : index === completedCount ? "current" : "upcoming",
    target: buildTarget(key),
    title: TILE_TITLES[index],
  })),
  title: "受動態",
})

describe("planJumpSequence", () => {
  describe("正常系", () => {
    it("演出待ちが 1 つなら、そのマスから現在地へ 1 回跳ぶ", () => {
      expect(planJumpSequence({ currentTileKey: "passive-voice.tenses-and-modals", pendingTileKeys: ["passive-voice.basics"], units: [buildUnit(1)] })).toEqual({
        instantTileKeys: [],
        steps: [{ completesUnitKey: null, fromTileKey: "passive-voice.basics", toTileKey: "passive-voice.tenses-and-modals" }],
      })
    })

    it("3 つまでは 1 マスずつ順に跳び、最後は現在地へ", () => {
      expect(planJumpSequence({ currentTileKey: "passive-voice.practice", pendingTileKeys: TILE_KEYS.slice(0, 3), units: [buildUnit(3)] }).steps).toEqual([
        { completesUnitKey: null, fromTileKey: "passive-voice.basics", toTileKey: "passive-voice.tenses-and-modals" },
        { completesUnitKey: null, fromTileKey: "passive-voice.tenses-and-modals", toTileKey: "passive-voice.by-and-phrases" },
        { completesUnitKey: null, fromTileKey: "passive-voice.by-and-phrases", toTileKey: "passive-voice.practice" },
      ])
    })

    it("3 つを超えたら、最後の前までをまとめて色を変え、最後の 1 マスだけ跳ぶ", () => {
      expect(planJumpSequence({ currentTileKey: "passive-voice.test", pendingTileKeys: TILE_KEYS.slice(0, 4), units: [buildUnit(4)] })).toEqual({
        instantTileKeys: TILE_KEYS.slice(0, 3),
        steps: [{ completesUnitKey: null, fromTileKey: "passive-voice.practice", toTileKey: "passive-voice.test" }],
      })
    })

    it("ユニットの最後のマスはユニットの完了の印を付け、パスの最後なら行き先が無い", () => {
      expect(planJumpSequence({ currentTileKey: null, pendingTileKeys: ["passive-voice.test"], units: [buildUnit(5)] }).steps).toEqual([
        { completesUnitKey: "passive-voice", fromTileKey: "passive-voice.test", toTileKey: null },
      ])
    })
  })

  describe("異常系", () => {
    it("演出待ちが無ければ何もしない", () => {
      expect(planJumpSequence({ currentTileKey: "passive-voice.basics", pendingTileKeys: [], units: [buildUnit(0)] })).toEqual({ instantTileKeys: [], steps: [] })
    })

    it("定義に無いキー（消したマス）は演出しない", () => {
      expect(planJumpSequence({ currentTileKey: "passive-voice.tenses-and-modals", pendingTileKeys: ["removed.tile", "passive-voice.basics"], units: [buildUnit(1)] }).steps).toHaveLength(1)
    })
  })
})

describe("rewindPendingTiles / buildSettledDisplay", () => {
  describe("正常系", () => {
    it("演出待ちのマスを完了から外し、最初に跳ぶマスを現在地にする", () => {
      const units = [buildUnit(2)]
      const plan = planJumpSequence({ currentTileKey: "passive-voice.by-and-phrases", pendingTileKeys: ["passive-voice.tenses-and-modals"], units })
      const display = rewindPendingTiles({ currentTileKey: "passive-voice.by-and-phrases", plan, units })
      expect([...display.completedTileKeys]).toEqual(["passive-voice.basics"])
      expect(display.currentTileKey).toBe("passive-voice.tenses-and-modals")
    })

    it("演出が無ければ api の状態のまま", () => {
      const units = [buildUnit(2)]
      const display = rewindPendingTiles({ currentTileKey: "passive-voice.by-and-phrases", plan: { instantTileKeys: [], steps: [] }, units })
      expect(display).toEqual(buildSettledDisplay({ currentTileKey: "passive-voice.by-and-phrases", units }))
    })
  })
})

describe("applyInstantTiles / applyJumpStep / resolveDisplayedTileState / countDisplayedCompletedTiles", () => {
  describe("正常系", () => {
    it("1 マス進めると、跳んだマスが完了になり、行き先が現在地になる", () => {
      const unit = buildUnit(1)
      const before = { completedTileKeys: new Set<string>(), currentTileKey: "passive-voice.basics" }
      const after = applyJumpStep(before, { completesUnitKey: null, fromTileKey: "passive-voice.basics", toTileKey: "passive-voice.tenses-and-modals" })
      expect(resolveDisplayedTileState(unit.tiles[0], before)).toBe("current")
      expect(resolveDisplayedTileState(unit.tiles[1], before)).toBe("upcoming")
      expect(resolveDisplayedTileState(unit.tiles[0], after)).toBe("completed")
      expect(resolveDisplayedTileState(unit.tiles[1], after)).toBe("current")
      expect(countDisplayedCompletedTiles(unit, after)).toBe(1)
    })

    it("まとめて色を変えたマスを完了に足す", () => {
      const display = applyInstantTiles({ completedTileKeys: new Set(["passive-voice.basics"]), currentTileKey: "passive-voice.practice" }, ["passive-voice.tenses-and-modals", "passive-voice.by-and-phrases"])
      expect([...display.completedTileKeys]).toEqual(["passive-voice.basics", "passive-voice.tenses-and-modals", "passive-voice.by-and-phrases"])
    })
  })

  describe("異常系", () => {
    it("鍵・取り残しのマスは api の状態のまま", () => {
      const tile = { ...buildUnit(0).tiles[4], state: "locked" as const }
      expect(resolveDisplayedTileState(tile, { completedTileKeys: new Set(), currentTileKey: "passive-voice.basics" })).toBe("locked")
    })
  })
})

describe("hasUnitCompletion", () => {
  describe("正常系", () => {
    it("ユニットの最後のマスを跳ぶときだけ真", () => {
      expect(hasUnitCompletion({ instantTileKeys: [], steps: [{ completesUnitKey: "passive-voice", fromTileKey: "passive-voice.test", toTileKey: null }] })).toBe(true)
      expect(hasUnitCompletion({ instantTileKeys: [], steps: [{ completesUnitKey: null, fromTileKey: "passive-voice.basics", toTileKey: "passive-voice.tenses-and-modals" }] })).toBe(false)
    })
  })

  describe("異常系", () => {
    it("演出が無ければ偽", () => {
      expect(hasUnitCompletion({ instantTileKeys: [], steps: [] })).toBe(false)
    })
  })
})

describe("buildCelebrationAnnouncement", () => {
  describe("正常系", () => {
    it("1 マスなら完了したマスと次のマスの名前を読み上げる", () => {
      const units = [buildUnit(1)]
      const plan = planJumpSequence({ currentTileKey: "passive-voice.tenses-and-modals", pendingTileKeys: ["passive-voice.basics"], units })
      expect(buildCelebrationAnnouncement({ plan, units })).toBe("『受動態の基本』を完了しました。次は『時制と助動詞の受動態』です。")
    })

    it("まとめて色を変えたマスでユニットを終えたときも、そのユニットを読み上げる", () => {
      const secondUnit: LearningPathUnit = {
        ...buildUnit(0),
        chapter_key: "relative-clauses",
        key: "relative-clauses",
        order: 2,
        tiles: buildUnit(0).tiles.map((tile, index) => ({ ...tile, key: `relative-clauses.${index}`, title: `関係詞 ${index + 1}` })),
        title: "関係詞",
      }
      const units = [buildUnit(5), secondUnit]
      const plan = planJumpSequence({
        currentTileKey: "relative-clauses.3",
        pendingTileKeys: ["passive-voice.test", "relative-clauses.0", "relative-clauses.1", "relative-clauses.2"],
        units,
      })
      expect(plan.instantTileKeys).toEqual(["passive-voice.test", "relative-clauses.0", "relative-clauses.1"])
      expect(buildCelebrationAnnouncement({ plan, units })).toBe("4 つのマスを完了しました。ユニット 1『受動態』を終えました。次は『関係詞 4』です。")
    })

    it("まとめて進んだときは数を、ユニットの完了とパスの最後も読み上げる", () => {
      const units = [buildUnit(5)]
      const plan = planJumpSequence({ currentTileKey: null, pendingTileKeys: TILE_KEYS.slice(1), units })
      expect(buildCelebrationAnnouncement({ plan, units })).toBe("4 つのマスを完了しました。ユニット 1『受動態』を終えました。すべてのマスを終えました。")
    })
  })

  describe("異常系", () => {
    it("演出が無ければ空", () => {
      expect(buildCelebrationAnnouncement({ plan: { instantTileKeys: [], steps: [] }, units: [buildUnit(0)] })).toBe("")
    })
  })
})

describe("chunkTileKeys", () => {
  /**
   * count 個のマスのキー（`unit.tile-0` から）を作る
   */
  const buildKeys = (count: number): string[] => Array.from({ length: count }, (_, index) => `unit.tile-${index}`)

  describe("正常系", () => {
    it("api が 1 回に受ける数ずつに分ける", () => {
      expect(chunkTileKeys(buildKeys(120), 50)?.map(chunk => chunk.length)).toEqual([50, 50, 20])
    })

    it("ちょうど割り切れるときは最後に空の組を作らない", () => {
      expect(chunkTileKeys(buildKeys(100), 50)?.map(chunk => chunk.length)).toEqual([50, 50])
    })

    it("同じキーが重なっていたら 1 つにしてから分ける", () => {
      expect(chunkTileKeys(["unit.a", "unit.b", "unit.a"], 50)).toEqual([["unit.a", "unit.b"]])
    })
  })

  describe("境界値", () => {
    it("重複を除いて 200 個までは分ける", () => {
      const keys = buildKeys(200)
      expect(chunkTileKeys([...keys, ...keys], 50)?.map(chunk => chunk.length)).toEqual([50, 50, 50, 50])
    })

    it("重複を除いても 200 個を超えたら null（送らない）", () => {
      expect(chunkTileKeys(buildKeys(201), 50)).toBeNull()
    })
  })

  describe("異常系", () => {
    it("空なら空", () => {
      expect(chunkTileKeys([], 50)).toEqual([])
    })
  })
})

describe("resolveCageState", () => {
  const lastTileKey = "passive-voice.test"

  describe("正常系", () => {
    it("ユニットの完了の演出中は opening", () => {
      const display = { completedTileKeys: new Set([lastTileKey]), currentTileKey: null }
      expect(resolveCageState({ display, isOpening: true, lastTileKey })).toBe("opening")
    })

    it("最後のマスが完了なら open、まだなら closed", () => {
      expect(resolveCageState({ display: { completedTileKeys: new Set([lastTileKey]), currentTileKey: null }, isOpening: false, lastTileKey })).toBe("open")
      expect(resolveCageState({ display: { completedTileKeys: new Set(), currentTileKey: lastTileKey }, isOpening: false, lastTileKey })).toBe("closed")
    })
  })
})
