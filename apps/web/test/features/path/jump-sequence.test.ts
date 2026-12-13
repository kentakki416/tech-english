import {
  applyInstantTiles,
  applyJumpStep,
  buildCelebrationAnnouncement,
  buildSettledDisplay,
  chunkTileKeys,
  countDisplayedCompletedTiles,
  hasLumiCelebration,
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

/**
 * 受動態を飛ばして次のユニットへ進んだ後に、受動態のマスを completedKeys だけ埋めた学習パス（受動態の残りは取り残し）を作る。
 * 次のユニットは先頭から secondUnitCompletedCount マス（省けば 1 マス）を完了にし、その次のマスを現在地にする
 */
const buildStrandedUnits = (completedKeys: string[], secondUnitCompletedCount = 1): LearningPathUnit[] => {
  const passiveVoice = buildUnit(0)
  const secondUnit = buildUnit(secondUnitCompletedCount)
  return [
    {
      ...passiveVoice,
      completed_tile_count: completedKeys.length,
      is_completed: completedKeys.length === TILE_KEYS.length,
      tiles: passiveVoice.tiles.map(tile => completedKeys.includes(tile.key)
        ? { ...tile, completed_at: "2026-12-04T09:00:00.000Z", state: "completed" }
        : { ...tile, state: "stranded" }),
    },
    {
      ...secondUnit,
      chapter_key: "relative-clauses",
      key: "relative-clauses",
      order: 2,
      tiles: secondUnit.tiles.map((tile, index) => ({ ...tile, key: `relative-clauses.${index}`, title: `関係詞 ${index + 1}` })),
      title: "関係詞",
    },
  ]
}

const STRANDED_CURRENT_TILE_KEY = "relative-clauses.1"

describe("planJumpSequence", () => {
  describe("正常系", () => {
    it("演出待ちが 1 つなら、そのマスから現在地へ 1 回跳ぶ", () => {
      expect(planJumpSequence({ currentTileKey: "passive-voice.tenses-and-modals", pendingTileKeys: ["passive-voice.basics"], units: [buildUnit(1)] })).toEqual({
        instantStrandedTileKeys: [],
        instantTileKeys: [],
        steps: [{ completesUnitKey: null, fromTileKey: "passive-voice.basics", isInPlace: false, toTileKey: "passive-voice.tenses-and-modals" }],
      })
    })

    it("3 つまでは 1 マスずつ順に跳び、最後は現在地へ", () => {
      expect(planJumpSequence({ currentTileKey: "passive-voice.practice", pendingTileKeys: TILE_KEYS.slice(0, 3), units: [buildUnit(3)] }).steps).toEqual([
        { completesUnitKey: null, fromTileKey: "passive-voice.basics", isInPlace: false, toTileKey: "passive-voice.tenses-and-modals" },
        { completesUnitKey: null, fromTileKey: "passive-voice.tenses-and-modals", isInPlace: false, toTileKey: "passive-voice.by-and-phrases" },
        { completesUnitKey: null, fromTileKey: "passive-voice.by-and-phrases", isInPlace: false, toTileKey: "passive-voice.practice" },
      ])
    })

    it("3 つを超えたら、最後の前までをまとめて色を変え、最後の 1 マスだけ跳ぶ", () => {
      expect(planJumpSequence({ currentTileKey: "passive-voice.test", pendingTileKeys: TILE_KEYS.slice(0, 4), units: [buildUnit(4)] })).toEqual({
        instantStrandedTileKeys: [],
        instantTileKeys: TILE_KEYS.slice(0, 3),
        steps: [{ completesUnitKey: null, fromTileKey: "passive-voice.practice", isInPlace: false, toTileKey: "passive-voice.test" }],
      })
    })

    it("ユニットの全部のマスを埋めた最後のマスはユニットの完了の印を付け、パスの最後なら行き先が無い", () => {
      expect(planJumpSequence({ currentTileKey: null, pendingTileKeys: ["passive-voice.test"], units: [buildUnit(5)] }).steps).toEqual([
        { completesUnitKey: "passive-voice", fromTileKey: "passive-voice.test", isInPlace: false, toTileKey: null },
      ])
    })

    it("取り残しの節を最後に埋めてユニットの全部のマスが埋まったら、その節のマスをその場で塗る歩にユニットの完了の印を付ける", () => {
      expect(planJumpSequence({ currentTileKey: STRANDED_CURRENT_TILE_KEY, pendingTileKeys: ["passive-voice.practice"], units: buildStrandedUnits(TILE_KEYS) }).steps).toEqual([
        { completesUnitKey: "passive-voice", fromTileKey: "passive-voice.practice", isInPlace: true, toTileKey: STRANDED_CURRENT_TILE_KEY },
      ])
    })

    it("取り残しの章末テストのマスの演出を見ないまま節で全部のマスを埋めたら、ユニットの完了の印は最後に埋めた節のマスにだけ付ける", () => {
      expect(planJumpSequence({
        currentTileKey: STRANDED_CURRENT_TILE_KEY,
        pendingTileKeys: ["passive-voice.test", "passive-voice.practice"],
        units: buildStrandedUnits(TILE_KEYS),
      }).steps.map(step => step.completesUnitKey)).toEqual([null, "passive-voice"])
    })

    it("取り残しのマスを埋めたら、ルミを跳ばさずに現在地に置いたまま、そのマスをその場で塗る", () => {
      expect(planJumpSequence({
        currentTileKey: STRANDED_CURRENT_TILE_KEY,
        pendingTileKeys: ["passive-voice.basics"],
        units: buildStrandedUnits(["passive-voice.basics"]),
      })).toEqual({
        instantStrandedTileKeys: [],
        instantTileKeys: [],
        steps: [{ completesUnitKey: null, fromTileKey: "passive-voice.basics", isInPlace: true, toTileKey: STRANDED_CURRENT_TILE_KEY }],
      })
    })

    it("取り残しのマスを 3 つより多く埋めたら、最後の前までをまとめて塗り、最後の 1 マスだけその場で塗る歩にする", () => {
      expect(planJumpSequence({ currentTileKey: STRANDED_CURRENT_TILE_KEY, pendingTileKeys: TILE_KEYS, units: buildStrandedUnits(TILE_KEYS) })).toEqual({
        instantStrandedTileKeys: TILE_KEYS.slice(0, 4),
        instantTileKeys: [],
        steps: [{ completesUnitKey: "passive-voice", fromTileKey: "passive-voice.test", isInPlace: true, toTileKey: STRANDED_CURRENT_TILE_KEY }],
      })
    })

    it("前へ進むマスが 3 つより多く、取り残しのマスも混ざるときは、前へ進むマスだけをまとめて色を変える", () => {
      expect(planJumpSequence({
        currentTileKey: "relative-clauses.4",
        pendingTileKeys: ["relative-clauses.0", "relative-clauses.1", "passive-voice.test", "relative-clauses.2", "relative-clauses.3"],
        units: buildStrandedUnits(["passive-voice.test"], 4),
      })).toEqual({
        instantStrandedTileKeys: [],
        instantTileKeys: ["relative-clauses.0", "relative-clauses.1", "relative-clauses.2"],
        steps: [
          { completesUnitKey: null, fromTileKey: "passive-voice.test", isInPlace: true, toTileKey: "relative-clauses.3" },
          { completesUnitKey: null, fromTileKey: "relative-clauses.3", isInPlace: false, toTileKey: "relative-clauses.4" },
        ],
      })
    })

    it("現在地のマスを埋めた後に取り残しのマスを埋めたら、跳ぶ歩は現在地へ進み、その場で塗る歩はルミの着いたマスに留まる", () => {
      const units = buildStrandedUnits(["passive-voice.test"])
      expect(planJumpSequence({ currentTileKey: STRANDED_CURRENT_TILE_KEY, pendingTileKeys: ["relative-clauses.0", "passive-voice.test"], units }).steps).toEqual([
        { completesUnitKey: null, fromTileKey: "relative-clauses.0", isInPlace: false, toTileKey: STRANDED_CURRENT_TILE_KEY },
        { completesUnitKey: null, fromTileKey: "passive-voice.test", isInPlace: true, toTileKey: STRANDED_CURRENT_TILE_KEY },
      ])
    })

    it("取り残しのマスを埋めた後に現在地のマスを埋めたら、その場で塗る歩は跳ぶ前のマスに留まり、そこから現在地へ跳ぶ", () => {
      const units = buildStrandedUnits(["passive-voice.test"], 2)
      expect(planJumpSequence({ currentTileKey: "relative-clauses.2", pendingTileKeys: ["passive-voice.test", "relative-clauses.1"], units }).steps).toEqual([
        { completesUnitKey: null, fromTileKey: "passive-voice.test", isInPlace: true, toTileKey: "relative-clauses.1" },
        { completesUnitKey: null, fromTileKey: "relative-clauses.1", isInPlace: false, toTileKey: "relative-clauses.2" },
      ])
    })
  })

  describe("異常系", () => {
    it("取り残しの章末テストのマスを前の節より先に埋めても、ユニットのマスが残っていればユニットの完了の印を付けない", () => {
      expect(planJumpSequence({
        currentTileKey: STRANDED_CURRENT_TILE_KEY,
        pendingTileKeys: ["passive-voice.test"],
        units: buildStrandedUnits(["passive-voice.test"]),
      })).toEqual({
        instantStrandedTileKeys: [],
        instantTileKeys: [],
        steps: [{ completesUnitKey: null, fromTileKey: "passive-voice.test", isInPlace: true, toTileKey: STRANDED_CURRENT_TILE_KEY }],
      })
    })

    it("演出待ちが無ければ何もしない", () => {
      expect(planJumpSequence({ currentTileKey: "passive-voice.basics", pendingTileKeys: [], units: [buildUnit(0)] })).toEqual({ instantStrandedTileKeys: [], instantTileKeys: [], steps: [] })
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

    it("その場で塗る歩だけなら、現在地は api のまま、塗るマスは取り残しに戻す", () => {
      const units = buildStrandedUnits(["passive-voice.basics"])
      const plan = planJumpSequence({ currentTileKey: STRANDED_CURRENT_TILE_KEY, pendingTileKeys: ["passive-voice.basics"], units })
      const display = rewindPendingTiles({ currentTileKey: STRANDED_CURRENT_TILE_KEY, plan, units })
      expect(display.currentTileKey).toBe(STRANDED_CURRENT_TILE_KEY)
      expect(resolveDisplayedTileState(units[0].tiles[0], display)).toBe("stranded")
      expect(resolveDisplayedTileState(units[0].tiles[0], applyJumpStep(display, plan.steps[0]))).toBe("completed")
      expect(applyJumpStep(display, plan.steps[0]).currentTileKey).toBe(STRANDED_CURRENT_TILE_KEY)
    })

    it("まとめて塗る取り残しのマスも取り残しに戻す", () => {
      const units = buildStrandedUnits(TILE_KEYS)
      const plan = planJumpSequence({ currentTileKey: STRANDED_CURRENT_TILE_KEY, pendingTileKeys: TILE_KEYS, units })
      const display = rewindPendingTiles({ currentTileKey: STRANDED_CURRENT_TILE_KEY, plan, units })
      expect(units[0].tiles.map(tile => resolveDisplayedTileState(tile, display))).toEqual(TILE_KEYS.map(() => "stranded"))
      expect(resolveDisplayedTileState(units[0].tiles[0], applyInstantTiles(display, plan.instantStrandedTileKeys))).toBe("completed")
    })

    it("演出が無ければ api の状態のまま", () => {
      const units = [buildUnit(2)]
      const display = rewindPendingTiles({ currentTileKey: "passive-voice.by-and-phrases", plan: { instantStrandedTileKeys: [], instantTileKeys: [], steps: [] }, units })
      expect(display).toEqual(buildSettledDisplay({ currentTileKey: "passive-voice.by-and-phrases", units }))
    })
  })
})

describe("applyInstantTiles / applyJumpStep / resolveDisplayedTileState / countDisplayedCompletedTiles", () => {
  describe("正常系", () => {
    it("1 マス進めると、跳んだマスが完了になり、行き先が現在地になる", () => {
      const unit = buildUnit(1)
      const before = { completedTileKeys: new Set<string>(), currentTileKey: "passive-voice.basics", strandedTileKeys: new Set<string>() }
      const after = applyJumpStep(before, { completesUnitKey: null, fromTileKey: "passive-voice.basics", isInPlace: false, toTileKey: "passive-voice.tenses-and-modals" })
      expect(resolveDisplayedTileState(unit.tiles[0], before)).toBe("current")
      expect(resolveDisplayedTileState(unit.tiles[1], before)).toBe("upcoming")
      expect(resolveDisplayedTileState(unit.tiles[0], after)).toBe("completed")
      expect(resolveDisplayedTileState(unit.tiles[1], after)).toBe("current")
      expect(countDisplayedCompletedTiles(unit, after)).toBe(1)
    })

    it("まとめて色を変えたマスを完了に足す", () => {
      const display = applyInstantTiles(
        { completedTileKeys: new Set(["passive-voice.basics"]), currentTileKey: "passive-voice.practice", strandedTileKeys: new Set() },
        ["passive-voice.tenses-and-modals", "passive-voice.by-and-phrases"],
      )
      expect([...display.completedTileKeys]).toEqual(["passive-voice.basics", "passive-voice.tenses-and-modals", "passive-voice.by-and-phrases"])
    })
  })

  describe("異常系", () => {
    it("鍵・取り残しのマスは api の状態のまま", () => {
      const tile = { ...buildUnit(0).tiles[4], state: "locked" as const }
      expect(resolveDisplayedTileState(tile, { completedTileKeys: new Set(), currentTileKey: "passive-voice.basics", strandedTileKeys: new Set() })).toBe("locked")
    })
  })
})

describe("hasLumiCelebration", () => {
  describe("正常系", () => {
    it("跳んでユニットを終える歩があるときだけ真", () => {
      expect(hasLumiCelebration({ instantStrandedTileKeys: [], instantTileKeys: [], steps: [{ completesUnitKey: "passive-voice", fromTileKey: "passive-voice.test", isInPlace: false, toTileKey: null }] })).toBe(true)
      expect(hasLumiCelebration({ instantStrandedTileKeys: [], instantTileKeys: [], steps: [{ completesUnitKey: null, fromTileKey: "passive-voice.basics", isInPlace: false, toTileKey: "passive-voice.tenses-and-modals" }] })).toBe(false)
    })
  })

  describe("異常系", () => {
    it("ユニットを終えるのがその場で塗る歩（ルミは跳ばない）なら偽", () => {
      expect(hasLumiCelebration({ instantStrandedTileKeys: [], instantTileKeys: [], steps: [{ completesUnitKey: "passive-voice", fromTileKey: "passive-voice.test", isInPlace: true, toTileKey: "relative-clauses.1" }] })).toBe(false)
    })

    it("演出が無ければ偽", () => {
      expect(hasLumiCelebration({ instantStrandedTileKeys: [], instantTileKeys: [], steps: [] })).toBe(false)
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

    it("取り残しのマスをまとめて塗ったときも数とユニットの完了を読み上げ、次は現在地のマス", () => {
      const units = buildStrandedUnits(TILE_KEYS)
      const plan = planJumpSequence({ currentTileKey: STRANDED_CURRENT_TILE_KEY, pendingTileKeys: TILE_KEYS, units })
      expect(buildCelebrationAnnouncement({ plan, units })).toBe("5 つのマスを完了しました。ユニット 1『受動態』を終えました。次は『関係詞 2』です。")
    })

    it("まとめて進んだときは数を、ユニットの完了とパスの最後も読み上げる", () => {
      const units = [buildUnit(5)]
      const plan = planJumpSequence({ currentTileKey: null, pendingTileKeys: TILE_KEYS.slice(1), units })
      expect(buildCelebrationAnnouncement({ plan, units })).toBe("4 つのマスを完了しました。ユニット 1『受動態』を終えました。すべてのマスを終えました。")
    })
  })

  describe("異常系", () => {
    it("取り残しの章末テストのマスを先に埋めただけなら、ユニットを終えたと読み上げない", () => {
      const units = buildStrandedUnits(["passive-voice.test"])
      const plan = planJumpSequence({ currentTileKey: STRANDED_CURRENT_TILE_KEY, pendingTileKeys: ["passive-voice.test"], units })
      expect(buildCelebrationAnnouncement({ plan, units })).toBe("『章末テスト』を完了しました。次は『関係詞 2』です。")
    })

    it("演出が無ければ空", () => {
      expect(buildCelebrationAnnouncement({ plan: { instantStrandedTileKeys: [], instantTileKeys: [], steps: [] }, units: [buildUnit(0)] })).toBe("")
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
  describe("正常系", () => {
    it("ユニットの完了の演出中は opening", () => {
      const unit = buildUnit(5)
      expect(resolveCageState({ display: buildSettledDisplay({ currentTileKey: null, units: [unit] }), isOpening: true, unit })).toBe("opening")
    })

    it("ユニットの全部のマスが完了なら open、マスが残っていれば closed", () => {
      const completedUnit = buildUnit(5)
      const ongoingUnit = buildUnit(4)
      expect(resolveCageState({ display: buildSettledDisplay({ currentTileKey: null, units: [completedUnit] }), isOpening: false, unit: completedUnit })).toBe("open")
      expect(resolveCageState({ display: buildSettledDisplay({ currentTileKey: "passive-voice.test", units: [ongoingUnit] }), isOpening: false, unit: ongoingUnit })).toBe("closed")
    })
  })

  describe("異常系", () => {
    it("取り残しの章末テストのマス（ユニットの最後のマス）だけが完了なら closed", () => {
      const units = buildStrandedUnits(["passive-voice.test"])
      expect(resolveCageState({ display: buildSettledDisplay({ currentTileKey: STRANDED_CURRENT_TILE_KEY, units }), isOpening: false, unit: units[0] })).toBe("closed")
    })

    it("ユニットを終えたマスを演出のために巻き戻している間は closed", () => {
      const units = buildStrandedUnits(TILE_KEYS)
      const plan = planJumpSequence({ currentTileKey: STRANDED_CURRENT_TILE_KEY, pendingTileKeys: ["passive-voice.practice"], units })
      const display = rewindPendingTiles({ currentTileKey: STRANDED_CURRENT_TILE_KEY, plan, units })
      expect(resolveCageState({ display, isOpening: false, unit: units[0] })).toBe("closed")
      expect(resolveCageState({ display: applyJumpStep(display, plan.steps[0]), isOpening: false, unit: units[0] })).toBe("open")
    })
  })
})
