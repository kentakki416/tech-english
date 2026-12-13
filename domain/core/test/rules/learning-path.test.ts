import {
  findGrammarTileToFill,
  findUnitCompletedByTile,
  findUnitsCompletedByTiles,
  listCompletedUnits,
  listStrandedTiles,
  resolvePathProgress,
  shouldAutoCompleteGrammarTile,
  shouldCompleteTile,
  summarizePathReach,
} from "../../src/rules/learning-path"
import type { PathCompletion, PathTileDefinition, PathUnitDefinition } from "../../src/types/learning-path"

/**
 * ISO 8601 の文字列を Date にする
 */
const parseDate = (iso: string): Date => new Date(iso)

const SECTION_1: PathTileDefinition = { key: "c1.basics", kind: "grammar_section", minutes: 9, sectionKey: "c1.basics", sectionKind: "read", title: "S1" }
const TEST_1: PathTileDefinition = { chapterKey: "c1", key: "c1.test", kind: "grammar_test", minutes: 10, title: "T1" }
const INSERTED_SECTION: PathTileDefinition = { key: "c1.inserted", kind: "grammar_section", minutes: 5, sectionKey: "c1.inserted", sectionKind: "read", title: "S0" }

const UNITS: PathUnitDefinition[] = [
  { chapterKey: "c1", description: "", key: "c1", tiles: [SECTION_1, TEST_1], title: "U1" },
  {
    chapterKey: "c2",
    description: "",
    key: "c2",
    tiles: [
      { key: "c2.basics", kind: "grammar_section", minutes: 9, sectionKey: "c2.basics", sectionKind: "read", title: "S2" },
      { chapterKey: "c2", key: "c2.test", kind: "grammar_test", minutes: 10, title: "T2" },
    ],
    title: "U2",
  },
]

const NO_LOCKED_UNITS: ReadonlySet<string> = new Set()

/**
 * マスの完了の記録から、テストの学習パス（既定は UNITS・鍵のユニットなし）の進み具合を求める
 */
const resolveProgress = (completions: PathCompletion[] = [], options: { lockedUnitKeys?: ReadonlySet<string>; units?: PathUnitDefinition[] } = {}) =>
  resolvePathProgress({ completions, lockedUnitKeys: options.lockedUnitKeys ?? NO_LOCKED_UNITS, units: options.units ?? UNITS })

/**
 * 学習パスの進み具合から、全ユニットのマスの状態を定義の順に並べる
 */
const listTileStates = (progress: ReturnType<typeof resolvePathProgress>) =>
  progress.units.flatMap((unit) => unit.tiles.map((tile) => tile.state))

/**
 * tileKey のマスを iso の時刻に埋めた完了の記録を作る
 */
const buildCompletion = (tileKey: string, iso: string): PathCompletion => ({ completedAt: parseDate(iso), tileKey })

describe("resolvePathProgress", () => {
  describe("正常系", () => {
    it("何も埋まっていなければ最初のマスが現在地で、始まった時刻は null", () => {
      const progress = resolveProgress()

      expect(progress.currentTile).toEqual(SECTION_1)
      expect(progress.currentTileStartedAt).toBeNull()
      expect(progress.isCompleted).toBe(false)
      expect(listTileStates(progress)).toEqual(["current", "upcoming", "upcoming", "upcoming"])
    })

    it("途中なら一番後ろの埋まったマスの次が現在地で、始まった時刻はそのマスの完了の時刻", () => {
      const progress = resolveProgress([buildCompletion("c1.basics", "2026-12-04T01:00:00Z")])

      expect(progress.currentTile).toEqual(TEST_1)
      expect(progress.currentTileStartedAt).toEqual(parseDate("2026-12-04T01:00:00Z"))
      expect(listTileStates(progress)).toEqual(["completed", "current", "upcoming", "upcoming"])
      expect(progress.units[0]).toEqual(expect.objectContaining({ completedAt: null, isCompleted: false }))
      expect(progress.units[0]?.tiles[0]?.completedAt).toEqual(parseDate("2026-12-04T01:00:00Z"))
    })

    it("ユニットの最後のマスを埋めると次のユニットの最初が現在地になり、ユニットは最後に埋まった時刻で完了する", () => {
      const progress = resolveProgress([
        buildCompletion("c1.basics", "2026-12-04T01:00:00Z"),
        buildCompletion("c1.test", "2026-12-04T02:00:00Z"),
      ])

      expect(progress.currentTile?.key).toBe("c2.basics")
      expect(progress.units[0]).toEqual(expect.objectContaining({ completedAt: parseDate("2026-12-04T02:00:00Z"), isCompleted: true }))
      expect(progress.units[1]).toEqual(expect.objectContaining({ completedAt: null, isCompleted: false }))
    })

    it("最後のマスまで埋まっていれば現在地は無く、全部完了", () => {
      const progress = resolveProgress(
        ["c1.basics", "c1.test", "c2.basics", "c2.test"].map((tileKey, index) =>
          buildCompletion(tileKey, `2026-12-0${index + 1}T00:00:00Z`)),
      )

      expect(progress.currentTile).toBeNull()
      expect(progress.currentTileStartedAt).toEqual(parseDate("2026-12-04T00:00:00Z"))
      expect(progress.isCompleted).toBe(true)
      expect(listTileStates(progress)).toEqual(["completed", "completed", "completed", "completed"])
    })

    it("完了の並びが定義の順と違っても、定義の順で一番後ろの埋まったマスの次が現在地", () => {
      const progress = resolveProgress([
        buildCompletion("c1.test", "2026-12-04T01:00:00Z"),
        buildCompletion("c1.basics", "2026-12-04T02:00:00Z"),
      ])

      expect(progress.currentTile?.key).toBe("c2.basics")
      expect(progress.currentTileStartedAt).toEqual(parseDate("2026-12-04T01:00:00Z"))
    })

    it("定義を変えて現在地より前にマスを差し込んでも、埋まったマスは残り、差し込んだマスは取り残しになる（現在地は引き戻さない）", () => {
      const inserted: PathUnitDefinition[] = [
        { ...UNITS[0], tiles: [INSERTED_SECTION, SECTION_1, TEST_1] },
        UNITS[1],
      ]

      const progress = resolveProgress([buildCompletion("c1.basics", "2026-12-04T01:00:00Z")], { units: inserted })

      expect(listTileStates(progress)).toEqual(["stranded", "completed", "current", "upcoming", "upcoming"])
      expect(progress.currentTile).toEqual(TEST_1)
    })

    it("取り残しのマスを後から埋めると完了になり、ユニットはそのマスの時刻で完了する", () => {
      const inserted: PathUnitDefinition[] = [{ ...UNITS[0], tiles: [INSERTED_SECTION, SECTION_1, TEST_1] }]

      const progress = resolveProgress(
        [
          buildCompletion("c1.basics", "2026-12-04T01:00:00Z"),
          buildCompletion("c1.test", "2026-12-04T02:00:00Z"),
          buildCompletion("c1.inserted", "2026-12-05T01:00:00Z"),
        ],
        { units: inserted },
      )

      expect(listTileStates(progress)).toEqual(["completed", "completed", "completed"])
      expect(progress.units[0]).toEqual(expect.objectContaining({ completedAt: parseDate("2026-12-05T01:00:00Z"), isCompleted: true }))
    })

    it("鍵のユニットのマスは現在地にせず飛ばし、鍵の状態にする", () => {
      const progress = resolveProgress([], { lockedUnitKeys: new Set(["c1"]) })

      expect(listTileStates(progress)).toEqual(["locked", "locked", "current", "upcoming"])
      expect(progress.currentTile?.key).toBe("c2.basics")
    })

    it("鍵のユニットより後のマスを埋めたら、鍵のマスは取り残しではなく鍵のまま", () => {
      const progress = resolveProgress([buildCompletion("c2.basics", "2026-12-04T01:00:00Z")], { lockedUnitKeys: new Set(["c1"]) })

      expect(listTileStates(progress)).toEqual(["locked", "locked", "completed", "current"])
    })

    it("鍵のユニットで埋まっているマスは完了のまま", () => {
      const progress = resolveProgress([buildCompletion("c1.basics", "2026-12-04T01:00:00Z")], { lockedUnitKeys: new Set(["c1"]) })

      expect(listTileStates(progress)).toEqual(["completed", "locked", "current", "upcoming"])
    })

    it("残りのマスがすべて鍵なら現在地は無く、全部完了とする", () => {
      const progress = resolveProgress(
        [buildCompletion("c1.basics", "2026-12-04T01:00:00Z"), buildCompletion("c1.test", "2026-12-04T02:00:00Z")],
        { lockedUnitKeys: new Set(["c2"]) },
      )

      expect(progress.currentTile).toBeNull()
      expect(progress.isCompleted).toBe(true)
      expect(listTileStates(progress)).toEqual(["completed", "completed", "locked", "locked"])
    })
  })

  describe("異常系", () => {
    it("定義から消えたキーの完了は無視する（状態にも現在地にも効かない）", () => {
      const progress = resolveProgress([buildCompletion("removed.basics", "2026-12-04T01:00:00Z")])

      expect(progress.currentTile).toEqual(SECTION_1)
      expect(progress.currentTileStartedAt).toBeNull()
      expect(listTileStates(progress)).toEqual(["current", "upcoming", "upcoming", "upcoming"])
    })

    it("ユニットが 1 つも無ければ現在地が無く、全部完了にしない（定義に無いキーの完了があっても）", () => {
      const progress = resolveProgress([buildCompletion("removed.basics", "2026-12-04T01:00:00Z")], { units: [] })

      expect(progress.currentTile).toBeNull()
      expect(progress.isCompleted).toBe(false)
      expect(progress.units).toEqual([])
    })

    it("マスの無いユニットしか無ければ、全部完了にしない", () => {
      const progress = resolveProgress([], { units: [{ chapterKey: "empty", description: "", key: "empty", tiles: [], title: "E" }] })

      expect(progress.currentTile).toBeNull()
      expect(progress.isCompleted).toBe(false)
    })

    it("マスの無いユニットは完了にしない", () => {
      const progress = resolveProgress([], { units: [{ chapterKey: "empty", description: "", key: "empty", tiles: [], title: "E" }, ...UNITS] })

      expect(progress.units[0]).toEqual(expect.objectContaining({ completedAt: null, isCompleted: false }))
      expect(progress.currentTile).toEqual(SECTION_1)
    })
  })
})

describe("findUnitCompletedByTile", () => {
  describe("正常系", () => {
    it("ユニットの中で最後に埋まったマスのときだけ、そのユニットを返す", () => {
      const progress = resolveProgress([
        buildCompletion("c1.basics", "2026-12-04T01:00:00Z"),
        buildCompletion("c1.test", "2026-12-04T02:00:00Z"),
      ])

      expect(findUnitCompletedByTile({ progress, tileKey: "c1.test" })?.unit.key).toBe("c1")
      expect(findUnitCompletedByTile({ progress, tileKey: "c1.basics" })).toBeNull()
    })

    it("取り残しを後から埋めてユニットが終わったら、最後に埋めた取り残しのマスで終わる", () => {
      const units: PathUnitDefinition[] = [{ ...UNITS[0], tiles: [INSERTED_SECTION, SECTION_1, TEST_1] }]
      const progress = resolveProgress(
        [
          buildCompletion("c1.basics", "2026-12-04T01:00:00Z"),
          buildCompletion("c1.test", "2026-12-04T02:00:00Z"),
          buildCompletion("c1.inserted", "2026-12-05T01:00:00Z"),
        ],
        { units },
      )

      expect(findUnitCompletedByTile({ progress, tileKey: "c1.inserted" })?.unit.key).toBe("c1")
      expect(findUnitCompletedByTile({ progress, tileKey: "c1.test" })).toBeNull()
    })

    it("同じ時刻に埋まったマス（1 つの活動で続けて埋めたマス）が最後なら、どちらのマスでも終わる", () => {
      const progress = resolveProgress([
        buildCompletion("c1.basics", "2026-12-04T01:00:00Z"),
        buildCompletion("c1.test", "2026-12-04T01:00:00Z"),
      ])

      expect(findUnitCompletedByTile({ progress, tileKey: "c1.basics" })?.unit.key).toBe("c1")
    })
  })

  describe("異常系", () => {
    it("ユニットが終わっていなければ null", () => {
      const progress = resolveProgress([buildCompletion("c1.basics", "2026-12-04T01:00:00Z")])

      expect(findUnitCompletedByTile({ progress, tileKey: "c1.basics" })).toBeNull()
    })

    it("定義に無いキーなら null", () => {
      const progress = resolveProgress([
        buildCompletion("c1.basics", "2026-12-04T01:00:00Z"),
        buildCompletion("c1.test", "2026-12-04T02:00:00Z"),
      ])

      expect(findUnitCompletedByTile({ progress, tileKey: "removed.basics" })).toBeNull()
    })
  })
})

describe("findUnitsCompletedByTiles", () => {
  /**
   * ユニットを終えたマスのキーと、そのユニットのキーの組を並べる
   */
  const listUnitKeys = (completed: ReturnType<typeof findUnitsCompletedByTiles>) =>
    [...completed].map(([tileKey, unit]) => [tileKey, unit.unit.key])

  describe("正常系", () => {
    it("ユニットの最後のマスを埋めたら、そのマスにユニットを返す", () => {
      const progress = resolveProgress([
        buildCompletion("c1.basics", "2026-12-04T01:00:00Z"),
        buildCompletion("c1.test", "2026-12-04T02:00:00Z"),
      ])

      expect(listUnitKeys(findUnitsCompletedByTiles({ progress, tileKeys: new Set(["c1.test"]) }))).toEqual([["c1.test", "c1"]])
    })

    it("1 つの活動でユニットのマスを全部埋めたら、定義の順で最後のマスにだけユニットを返す", () => {
      const progress = resolveProgress([
        buildCompletion("c1.basics", "2026-12-04T01:00:00Z"),
        buildCompletion("c1.test", "2026-12-04T01:00:00Z"),
      ])

      expect(listUnitKeys(findUnitsCompletedByTiles({ progress, tileKeys: new Set(["c1.basics", "c1.test"]) }))).toEqual([["c1.test", "c1"]])
    })

    it("1 つの活動で 2 つのユニットを終えたら、ユニットごとに返す", () => {
      const progress = resolveProgress(["c1.basics", "c1.test", "c2.basics", "c2.test"].map((key) => buildCompletion(key, "2026-12-04T01:00:00Z")))

      expect(listUnitKeys(findUnitsCompletedByTiles({ progress, tileKeys: new Set(["c1.basics", "c1.test", "c2.basics", "c2.test"]) }))).toEqual([
        ["c1.test", "c1"],
        ["c2.test", "c2"],
      ])
    })
  })

  describe("異常系", () => {
    it("ユニットを終えていなければ空", () => {
      const progress = resolveProgress([buildCompletion("c1.basics", "2026-12-04T01:00:00Z")])

      expect(findUnitsCompletedByTiles({ progress, tileKeys: new Set(["c1.basics"]) }).size).toBe(0)
    })

    it("終えたユニットでも、ユニットの最後に埋まったマスでなければ空", () => {
      const progress = resolveProgress([
        buildCompletion("c1.basics", "2026-12-04T01:00:00Z"),
        buildCompletion("c1.test", "2026-12-04T02:00:00Z"),
      ])

      expect(findUnitsCompletedByTiles({ progress, tileKeys: new Set(["c1.basics"]) }).size).toBe(0)
    })

    it("定義に無いキー・空の集合なら空", () => {
      const progress = resolveProgress([
        buildCompletion("c1.basics", "2026-12-04T01:00:00Z"),
        buildCompletion("c1.test", "2026-12-04T02:00:00Z"),
      ])

      expect(findUnitsCompletedByTiles({ progress, tileKeys: new Set(["removed.basics"]) }).size).toBe(0)
      expect(findUnitsCompletedByTiles({ progress, tileKeys: new Set() }).size).toBe(0)
    })
  })
})

describe("listCompletedUnits", () => {
  describe("正常系", () => {
    it("全部のマスが埋まったユニットだけを定義の順に返す", () => {
      const progress = resolveProgress([
        buildCompletion("c1.basics", "2026-12-04T01:00:00Z"),
        buildCompletion("c1.test", "2026-12-04T02:00:00Z"),
        buildCompletion("c2.basics", "2026-12-04T03:00:00Z"),
      ])

      expect(listCompletedUnits({ progress }).map((unit) => unit.unit.key)).toEqual(["c1"])
    })
  })

  describe("異常系", () => {
    it("何も埋まっていなければ空", () => {
      expect(listCompletedUnits({ progress: resolveProgress() })).toEqual([])
    })
  })
})

describe("findGrammarTileToFill", () => {
  const TEST_2: PathTileDefinition = { chapterKey: "c2", key: "c2.test", kind: "grammar_test", minutes: 10, title: "T2" }
  const NO_COMPLETED_GRAMMAR_KEYS: ReadonlySet<string> = new Set()

  /**
   * sectionKey の節を完了した活動（マスを埋めるかの判定に渡す形）を作る
   */
  const buildSectionCompletion = (sectionKey: string) => ({ kind: "grammar_section_completion", sectionKey }) as const

  /**
   * 鍵の章 c1 を飛ばして c2 の節を埋めた後に、鍵が外れた進み具合（c1 の 2 マスが取り残しで、現在地は c2 の章末テスト）を作る
   */
  const resolveUnlockedAfterSkip = () => resolveProgress([buildCompletion("c2.basics", "2026-12-04T01:00:00Z")])

  describe("正常系", () => {
    it("現在地のマスが活動の節なら、活動で埋めるマスとして返す", () => {
      expect(findGrammarTileToFill({ activity: buildSectionCompletion("c1.basics"), completedGrammarKeys: NO_COMPLETED_GRAMMAR_KEYS, progress: resolveProgress() }))
        .toEqual({ isActivityTile: true, tile: SECTION_1 })
    })

    it("現在地のマスの節を棚で終えていたら、活動なしで埋めるマスとして返す", () => {
      expect(findGrammarTileToFill({ activity: buildSectionCompletion("c2.basics"), completedGrammarKeys: new Set(["c1.basics"]), progress: resolveProgress() }))
        .toEqual({ isActivityTile: false, tile: SECTION_1 })
    })

    it("鍵の章を飛ばして先へ進んだ後に鍵が外れたら、飛ばした章のマス（取り残し）を活動で埋める", () => {
      const progress = resolveUnlockedAfterSkip()

      expect(listTileStates(progress)).toEqual(["stranded", "stranded", "completed", "current"])
      expect(findGrammarTileToFill({ activity: buildSectionCompletion("c1.basics"), completedGrammarKeys: NO_COMPLETED_GRAMMAR_KEYS, progress }))
        .toEqual({ isActivityTile: true, tile: SECTION_1 })
    })

    it("取り残しのマスは順を問わずに埋める（前の節がまだでも章末テストのマスを埋める）", () => {
      expect(findGrammarTileToFill({
        activity: { chapterKey: "c1", kind: "grammar_test_submission" },
        completedGrammarKeys: NO_COMPLETED_GRAMMAR_KEYS,
        progress: resolveUnlockedAfterSkip(),
      })).toEqual({ isActivityTile: true, tile: TEST_1 })
    })

    it("棚で終えていた取り残しのマスは、現在地の活動のマスより先に、活動なしで埋めるマスとして返す", () => {
      expect(findGrammarTileToFill({
        activity: { chapterKey: "c2", kind: "grammar_test_submission" },
        completedGrammarKeys: new Set(["c1.basics"]),
        progress: resolveUnlockedAfterSkip(),
      })).toEqual({ isActivityTile: false, tile: SECTION_1 })
    })

    it("埋める取り残しが無ければ、現在地の活動のマスを返す", () => {
      expect(findGrammarTileToFill({
        activity: { chapterKey: "c2", kind: "grammar_test_submission" },
        completedGrammarKeys: NO_COMPLETED_GRAMMAR_KEYS,
        progress: resolveUnlockedAfterSkip(),
      })).toEqual({ isActivityTile: true, tile: TEST_2 })
    })
  })

  describe("異常系", () => {
    it("鍵のマスは、現在地より前でも、活動の節でも棚で終えていても埋めない", () => {
      const progress = resolveProgress([buildCompletion("c2.basics", "2026-12-04T01:00:00Z")], { lockedUnitKeys: new Set(["c1"]) })

      expect(findGrammarTileToFill({ activity: buildSectionCompletion("c1.basics"), completedGrammarKeys: new Set(["c1.basics", "c1.test"]), progress })).toBeNull()
    })

    it("現在地より後のまだのマスは、活動の節でも棚で終えていても埋めない", () => {
      expect(findGrammarTileToFill({ activity: buildSectionCompletion("c2.basics"), completedGrammarKeys: new Set(["c2.basics"]), progress: resolveProgress() })).toBeNull()
    })

    it("埋まったマスは、活動の節でももう一度返さない", () => {
      const progress = resolveProgress([buildCompletion("c1.basics", "2026-12-04T01:00:00Z")])

      expect(findGrammarTileToFill({ activity: buildSectionCompletion("c1.basics"), completedGrammarKeys: new Set(["c1.basics"]), progress })).toBeNull()
    })

    it("全部のマスが埋まっていれば null", () => {
      const progress = resolveProgress(["c1.basics", "c1.test", "c2.basics", "c2.test"].map((key) => buildCompletion(key, "2026-12-04T01:00:00Z")))

      expect(findGrammarTileToFill({ activity: buildSectionCompletion("c1.basics"), completedGrammarKeys: new Set(["c1.basics"]), progress })).toBeNull()
    })
  })
})

describe("listStrandedTiles", () => {
  describe("正常系", () => {
    it("現在地より前のまだのマスを定義の順に返し、鍵・現在地・未到達のマスは返さない", () => {
      const progress = resolveProgress([buildCompletion("c2.basics", "2026-12-04T01:00:00Z")])

      expect(listStrandedTiles(progress)).toEqual([SECTION_1, TEST_1])
      expect(listStrandedTiles(resolveProgress([buildCompletion("c2.basics", "2026-12-04T01:00:00Z")], { lockedUnitKeys: new Set(["c1"]) }))).toEqual([])
    })
  })

  describe("異常系", () => {
    it("取り残しが無ければ空", () => {
      expect(listStrandedTiles(resolveProgress([buildCompletion("c1.basics", "2026-12-04T01:00:00Z")]))).toEqual([])
    })
  })
})

describe("shouldCompleteTile", () => {
  const SECTION_COMPLETION = { kind: "grammar_section_completion", sectionKey: "c1.basics" } as const
  const TEST_SUBMISSION = { chapterKey: "c1", kind: "grammar_test_submission" } as const

  describe("正常系", () => {
    it("節の完了は同じ節のマスを埋める", () => {
      expect(shouldCompleteTile({ activity: SECTION_COMPLETION, tile: SECTION_1 })).toBe(true)
    })

    it("章末テストの採点は同じ章の章末テストのマスを埋める", () => {
      expect(shouldCompleteTile({ activity: TEST_SUBMISSION, tile: TEST_1 })).toBe(true)
    })
  })

  describe("異常系", () => {
    it.each([
      ["節の完了と別の節のマス", SECTION_COMPLETION, INSERTED_SECTION],
      ["節の完了と章末テストのマス", SECTION_COMPLETION, TEST_1],
      ["章末テストの採点と別の章の章末テストのマス", TEST_SUBMISSION, { chapterKey: "c2", key: "c2.test", kind: "grammar_test", minutes: 10, title: "T2" } as const],
      ["章末テストの採点と節のマス", TEST_SUBMISSION, SECTION_1],
    ])("%s なら埋めない", (_label, activity, tile) => {
      expect(shouldCompleteTile({ activity, tile })).toBe(false)
    })
  })
})

describe("shouldAutoCompleteGrammarTile", () => {
  describe("正常系", () => {
    it("完了した節のマスは続けて埋める", () => {
      expect(shouldAutoCompleteGrammarTile({ completedGrammarKeys: new Set(["c1.basics"]), tile: SECTION_1 })).toBe(true)
    })

    it("採点した章末テスト（{章のキー}.test）のマスは続けて埋める", () => {
      expect(shouldAutoCompleteGrammarTile({ completedGrammarKeys: new Set(["c1.test"]), tile: TEST_1 })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("まだの節・まだの章末テストのマスは埋めない", () => {
      const completedGrammarKeys = new Set(["c1.inserted", "c2.test"])

      expect(shouldAutoCompleteGrammarTile({ completedGrammarKeys, tile: SECTION_1 })).toBe(false)
      expect(shouldAutoCompleteGrammarTile({ completedGrammarKeys, tile: TEST_1 })).toBe(false)
    })
  })
})

describe("summarizePathReach", () => {
  describe("正常系", () => {
    it("何も埋まっていなければ、最初のユニットが現在地で、終えたユニットは 0・始めていない", () => {
      expect(summarizePathReach(resolveProgress())).toEqual({ completedUnitCount: 0, currentUnitNumber: 1, hasStarted: false, unitStates: ["current", "upcoming"] })
    })

    it("最初のユニットを終えたら、次のユニットが現在地", () => {
      const progress = resolveProgress([buildCompletion("c1.basics", "2026-12-01T00:00:00Z"), buildCompletion("c1.test", "2026-12-02T00:00:00Z")])

      expect(summarizePathReach(progress)).toEqual({ completedUnitCount: 1, currentUnitNumber: 2, hasStarted: true, unitStates: ["completed", "current"] })
    })

    it("後ろのマスを先に埋めて取り残しがあるユニットは stranded", () => {
      const progress = resolveProgress([buildCompletion("c2.basics", "2026-12-01T00:00:00Z")])

      expect(summarizePathReach(progress)).toEqual({ completedUnitCount: 0, currentUnitNumber: 2, hasStarted: true, unitStates: ["stranded", "current"] })
    })
  })

  describe("異常系", () => {
    it("残りのユニットが鍵なら、現在地のユニットは null で、鍵のユニットは locked", () => {
      const progress = resolveProgress(
        [buildCompletion("c1.basics", "2026-12-01T00:00:00Z"), buildCompletion("c1.test", "2026-12-02T00:00:00Z")],
        { lockedUnitKeys: new Set(["c2"]) },
      )

      expect(summarizePathReach(progress)).toEqual({ completedUnitCount: 1, currentUnitNumber: null, hasStarted: true, unitStates: ["completed", "locked"] })
    })

    it("全部のユニットを終えたら、現在地のユニットは null", () => {
      const progress = resolveProgress(["c1.basics", "c1.test", "c2.basics", "c2.test"].map((key) => buildCompletion(key, "2026-12-01T00:00:00Z")))

      expect(summarizePathReach(progress)).toEqual({ completedUnitCount: 2, currentUnitNumber: null, hasStarted: true, unitStates: ["completed", "completed"] })
    })
  })
})
