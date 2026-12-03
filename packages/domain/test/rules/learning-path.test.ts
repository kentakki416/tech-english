import { LEARNING_PATH_UNITS, PATH_TILE_KINDS, VOCABULARY_TILE_REVIEW_COUNT } from "../../src/const/learning-path"
import {
  findPathTile,
  findUnitCompletedByTile,
  listCompletedUnits,
  resolvePathProgress,
  shouldAutoCompleteTile,
  shouldCompleteTile,
} from "../../src/rules/learning-path"
import type { PathCompletion, PathTileDefinition, PathUnitDefinition } from "../../src/types/learning-path"

const at = (iso: string): Date => new Date(iso)

/**
 * 公開したユニットのキーとマスのキーの並び。ユニットを公開したら（main にマージしたら）ここに足し、後から書き換えない
 */
const RELEASED_UNIT_TILE_KEYS = [
  {
    key: "warmup",
    tileKeys: ["warmup.reading-1", "warmup.vocabulary-1", "warmup.reading-2", "warmup.vocabulary-2", "warmup.reading-3"],
  },
]

const READING_1: PathTileDefinition = { key: "u1.reading-1", kind: "reading", minutes: 10, title: "R1" }
const VOCABULARY_1: PathTileDefinition = { key: "u1.vocabulary-1", kind: "vocabulary", minutes: 4, title: "V1" }
const GRAMMAR_SECTION: PathTileDefinition = { key: "s.basics", kind: "grammar_section", minutes: 5, sectionKey: "s.basics", title: "G" }

const UNITS: PathUnitDefinition[] = [
  { description: "", key: "u1", tiles: [READING_1, VOCABULARY_1], title: "U1" },
  {
    description: "",
    key: "u2",
    tiles: [
      { key: "u2.reading-1", kind: "reading", minutes: 10, title: "R2" },
      { key: "u2.reading-2", kind: "reading", minutes: 10, title: "R3" },
    ],
    title: "U2",
  },
]

const NO_LOCKED_UNITS: ReadonlySet<string> = new Set()

const resolve = (completions: PathCompletion[] = [], options: { lockedUnitKeys?: ReadonlySet<string>; units?: PathUnitDefinition[] } = {}) =>
  resolvePathProgress({ completions, lockedUnitKeys: options.lockedUnitKeys ?? NO_LOCKED_UNITS, units: options.units ?? UNITS })

const listStates = (progress: ReturnType<typeof resolvePathProgress>) =>
  progress.units.flatMap((unit) => unit.tiles.map((tile) => tile.state))

const complete = (tileKey: string, iso: string): PathCompletion => ({ completedAt: at(iso), tileKey })

describe("LEARNING_PATH_UNITS", () => {
  describe("正常系", () => {
    it("マスのキーがすべて一意で、ユニットのキーと「.」で始まる", () => {
      const keys = LEARNING_PATH_UNITS.flatMap((unit) => unit.tiles.map((tile) => tile.key))
      expect(new Set(keys).size).toBe(keys.length)
      for (const unit of LEARNING_PATH_UNITS) {
        for (const tile of unit.tiles) expect(tile.key.startsWith(`${unit.key}.`)).toBe(true)
      }
    })

    it("ユニットのキーがすべて一意", () => {
      const keys = LEARNING_PATH_UNITS.map((unit) => unit.key)
      expect(new Set(keys).size).toBe(keys.length)
    })

    it("マスの種類は PATH_TILE_KINDS のどれかで、最初のマスは読解（単語帳のカードは問題を解いて初めてできるため）", () => {
      const tiles = LEARNING_PATH_UNITS.flatMap((unit) => unit.tiles)
      for (const tile of tiles) expect(PATH_TILE_KINDS).toContain(tile.kind)
      expect(tiles[0]?.kind).toBe("reading")
    })

    it("公開したユニットとそのマスのキーの並びが変わっていない（ユニットを後ろに足すのだけ許す）", () => {
      const releasedUnits = LEARNING_PATH_UNITS.slice(0, RELEASED_UNIT_TILE_KEYS.length)

      expect(releasedUnits.map((unit) => ({ key: unit.key, tileKeys: unit.tiles.map((tile) => tile.key) }))).toEqual(RELEASED_UNIT_TILE_KEYS)
    })
  })
})

describe("resolvePathProgress", () => {
  describe("正常系", () => {
    it("何も埋まっていなければ最初のマスが現在地で、始まった時刻は null", () => {
      const progress = resolve()

      expect(progress.currentTile).toEqual(READING_1)
      expect(progress.currentTileStartedAt).toBeNull()
      expect(progress.isCompleted).toBe(false)
      expect(listStates(progress)).toEqual(["current", "upcoming", "upcoming", "upcoming"])
    })

    it("途中なら一番後ろの埋まったマスの次が現在地で、始まった時刻はそのマスの完了の時刻", () => {
      const progress = resolve([complete("u1.reading-1", "2026-12-04T01:00:00Z")])

      expect(progress.currentTile).toEqual(VOCABULARY_1)
      expect(progress.currentTileStartedAt).toEqual(at("2026-12-04T01:00:00Z"))
      expect(listStates(progress)).toEqual(["completed", "current", "upcoming", "upcoming"])
      expect(progress.units[0]).toEqual(expect.objectContaining({ completedAt: null, isCompleted: false }))
      expect(progress.units[0]?.tiles[0]?.completedAt).toEqual(at("2026-12-04T01:00:00Z"))
    })

    it("ユニットの最後のマスを埋めると次のユニットの最初が現在地になり、ユニットは最後に埋まった時刻で完了する", () => {
      const progress = resolve([
        complete("u1.reading-1", "2026-12-04T01:00:00Z"),
        complete("u1.vocabulary-1", "2026-12-04T02:00:00Z"),
      ])

      expect(progress.currentTile?.key).toBe("u2.reading-1")
      expect(progress.units[0]).toEqual(expect.objectContaining({ completedAt: at("2026-12-04T02:00:00Z"), isCompleted: true }))
      expect(progress.units[1]).toEqual(expect.objectContaining({ completedAt: null, isCompleted: false }))
    })

    it("最後のマスまで埋まっていれば現在地は無く、全部完了", () => {
      const progress = resolve(
        ["u1.reading-1", "u1.vocabulary-1", "u2.reading-1", "u2.reading-2"].map((tileKey, index) =>
          complete(tileKey, `2026-12-0${index + 1}T00:00:00Z`)),
      )

      expect(progress.currentTile).toBeNull()
      expect(progress.currentTileStartedAt).toEqual(at("2026-12-04T00:00:00Z"))
      expect(progress.isCompleted).toBe(true)
      expect(listStates(progress)).toEqual(["completed", "completed", "completed", "completed"])
    })

    it("完了の並びが定義の順と違っても、定義の順で一番後ろの埋まったマスの次が現在地", () => {
      const progress = resolve([
        complete("u1.vocabulary-1", "2026-12-04T01:00:00Z"),
        complete("u1.reading-1", "2026-12-04T02:00:00Z"),
      ])

      expect(progress.currentTile?.key).toBe("u2.reading-1")
      expect(progress.currentTileStartedAt).toEqual(at("2026-12-04T01:00:00Z"))
    })

    it("定義を変えて現在地より前にマスを差し込んでも、埋まったマスは残り、差し込んだマスは取り残しになる（現在地は引き戻さない）", () => {
      const inserted: PathUnitDefinition[] = [
        { ...UNITS[0], tiles: [GRAMMAR_SECTION, READING_1, VOCABULARY_1] },
        UNITS[1],
      ]

      const progress = resolve([complete("u1.reading-1", "2026-12-04T01:00:00Z")], { units: inserted })

      expect(listStates(progress)).toEqual(["stranded", "completed", "current", "upcoming", "upcoming"])
      expect(progress.currentTile).toEqual(VOCABULARY_1)
    })

    it("取り残しのマスを後から埋めると完了になり、ユニットはそのマスの時刻で完了する", () => {
      const inserted: PathUnitDefinition[] = [{ ...UNITS[0], tiles: [GRAMMAR_SECTION, READING_1, VOCABULARY_1] }]

      const progress = resolve(
        [
          complete("u1.reading-1", "2026-12-04T01:00:00Z"),
          complete("u1.vocabulary-1", "2026-12-04T02:00:00Z"),
          complete("s.basics", "2026-12-05T01:00:00Z"),
        ],
        { units: inserted },
      )

      expect(listStates(progress)).toEqual(["completed", "completed", "completed"])
      expect(progress.units[0]).toEqual(expect.objectContaining({ completedAt: at("2026-12-05T01:00:00Z"), isCompleted: true }))
    })

    it("鍵のユニットのマスは現在地にせず飛ばし、鍵の状態にする", () => {
      const progress = resolve([], { lockedUnitKeys: new Set(["u1"]) })

      expect(listStates(progress)).toEqual(["locked", "locked", "current", "upcoming"])
      expect(progress.currentTile?.key).toBe("u2.reading-1")
    })

    it("鍵のユニットより後のマスを埋めたら、鍵のマスは取り残しではなく鍵のまま", () => {
      const progress = resolve([complete("u2.reading-1", "2026-12-04T01:00:00Z")], { lockedUnitKeys: new Set(["u1"]) })

      expect(listStates(progress)).toEqual(["locked", "locked", "completed", "current"])
    })

    it("鍵のユニットで埋まっているマスは完了のまま", () => {
      const progress = resolve([complete("u1.reading-1", "2026-12-04T01:00:00Z")], { lockedUnitKeys: new Set(["u1"]) })

      expect(listStates(progress)).toEqual(["completed", "locked", "current", "upcoming"])
    })

    it("残りのマスがすべて鍵なら現在地は無く、全部完了とする", () => {
      const progress = resolve(
        [complete("u1.reading-1", "2026-12-04T01:00:00Z"), complete("u1.vocabulary-1", "2026-12-04T02:00:00Z")],
        { lockedUnitKeys: new Set(["u2"]) },
      )

      expect(progress.currentTile).toBeNull()
      expect(progress.isCompleted).toBe(true)
      expect(listStates(progress)).toEqual(["completed", "completed", "locked", "locked"])
    })
  })

  describe("異常系", () => {
    it("定義から消えたキーの完了は無視する（状態にも現在地にも効かない）", () => {
      const progress = resolve([complete("removed.reading-9", "2026-12-04T01:00:00Z")])

      expect(progress.currentTile).toEqual(READING_1)
      expect(progress.currentTileStartedAt).toBeNull()
      expect(listStates(progress)).toEqual(["current", "upcoming", "upcoming", "upcoming"])
    })

    it("マスが 1 つも無い定義では現在地が無く、全部完了とする", () => {
      const progress = resolve([], { units: [] })

      expect(progress.currentTile).toBeNull()
      expect(progress.isCompleted).toBe(true)
      expect(progress.units).toEqual([])
    })

    it("マスの無いユニットは完了にしない", () => {
      const progress = resolve([], { units: [{ description: "", key: "empty", tiles: [], title: "E" }, ...UNITS] })

      expect(progress.units[0]).toEqual(expect.objectContaining({ completedAt: null, isCompleted: false }))
      expect(progress.currentTile).toEqual(READING_1)
    })
  })
})

describe("shouldCompleteTile", () => {
  describe("正常系", () => {
    it("読解の提出は読解のマスを埋める", () => {
      expect(shouldCompleteTile({ activity: { kind: "reading_submission" }, tile: READING_1 })).toBe(true)
    })

    it(`単語の答えは ${VOCABULARY_TILE_REVIEW_COUNT} 枚目で埋める（境界値）`, () => {
      expect(shouldCompleteTile({ activity: { answeredCount: 10, kind: "vocabulary_review", remainingCount: 5 }, tile: VOCABULARY_1 })).toBe(true)
    })

    it("10 枚を超えていても埋める", () => {
      expect(shouldCompleteTile({ activity: { answeredCount: 11, kind: "vocabulary_review", remainingCount: 5 }, tile: VOCABULARY_1 })).toBe(true)
    })

    it("10 枚に届かなくても今日の分が 0 枚になれば埋める", () => {
      expect(shouldCompleteTile({ activity: { answeredCount: 3, kind: "vocabulary_review", remainingCount: 0 }, tile: VOCABULARY_1 })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("9 枚で今日の分が残っていれば埋めない（境界値）", () => {
      expect(shouldCompleteTile({ activity: { answeredCount: 9, kind: "vocabulary_review", remainingCount: 1 }, tile: VOCABULARY_1 })).toBe(false)
    })

    it("種類が合わなければ埋めない", () => {
      expect(shouldCompleteTile({ activity: { kind: "reading_submission" }, tile: VOCABULARY_1 })).toBe(false)
      expect(shouldCompleteTile({ activity: { answeredCount: 10, kind: "vocabulary_review", remainingCount: 0 }, tile: READING_1 })).toBe(false)
      expect(shouldCompleteTile({ activity: { kind: "reading_submission" }, tile: GRAMMAR_SECTION })).toBe(false)
      expect(shouldCompleteTile({ activity: { answeredCount: 10, kind: "vocabulary_review", remainingCount: 0 }, tile: GRAMMAR_SECTION })).toBe(false)
    })
  })
})

describe("shouldAutoCompleteTile", () => {
  describe("正常系", () => {
    it("単語のマスで今日の分が 0 枚なら活動なしで埋める", () => {
      expect(shouldAutoCompleteTile({ tile: VOCABULARY_1, vocabularyRemainingCount: 0 })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("今日の分が 1 枚でも残っていれば埋めない（境界値）", () => {
      expect(shouldAutoCompleteTile({ tile: VOCABULARY_1, vocabularyRemainingCount: 1 })).toBe(false)
    })

    it("単語のマスでなければ埋めない", () => {
      expect(shouldAutoCompleteTile({ tile: READING_1, vocabularyRemainingCount: 0 })).toBe(false)
      expect(shouldAutoCompleteTile({ tile: GRAMMAR_SECTION, vocabularyRemainingCount: 0 })).toBe(false)
    })
  })
})

describe("findPathTile", () => {
  describe("正常系", () => {
    it("キーのマスとそのユニットを返す", () => {
      expect(findPathTile({ tileKey: "u2.reading-2", units: UNITS })).toEqual({ tile: UNITS[1]?.tiles[1], unit: UNITS[1] })
    })
  })

  describe("異常系", () => {
    it("定義に無いキーなら null", () => {
      expect(findPathTile({ tileKey: "removed.reading-9", units: UNITS })).toBeNull()
    })
  })
})

describe("findUnitCompletedByTile", () => {
  describe("正常系", () => {
    it("ユニットの中で最後に埋まったマスのときだけ、そのユニットを返す", () => {
      const progress = resolve([
        complete("u1.reading-1", "2026-12-04T01:00:00Z"),
        complete("u1.vocabulary-1", "2026-12-04T02:00:00Z"),
      ])

      expect(findUnitCompletedByTile({ progress, tileKey: "u1.vocabulary-1" })?.unit.key).toBe("u1")
      expect(findUnitCompletedByTile({ progress, tileKey: "u1.reading-1" })).toBeNull()
    })

    it("取り残しを後から埋めてユニットが終わったら、最後に埋めた取り残しのマスで終わる", () => {
      const units: PathUnitDefinition[] = [{ ...UNITS[0], tiles: [GRAMMAR_SECTION, READING_1, VOCABULARY_1] }]
      const progress = resolve(
        [
          complete("u1.reading-1", "2026-12-04T01:00:00Z"),
          complete("u1.vocabulary-1", "2026-12-04T02:00:00Z"),
          complete("s.basics", "2026-12-05T01:00:00Z"),
        ],
        { units },
      )

      expect(findUnitCompletedByTile({ progress, tileKey: "s.basics" })?.unit.key).toBe("u1")
      expect(findUnitCompletedByTile({ progress, tileKey: "u1.vocabulary-1" })).toBeNull()
    })

    it("同じ時刻に埋まったマス（自動で埋めた単語のマス）が最後なら、どちらのマスでも終わる", () => {
      const progress = resolve([
        complete("u1.reading-1", "2026-12-04T01:00:00Z"),
        complete("u1.vocabulary-1", "2026-12-04T01:00:00Z"),
      ])

      expect(findUnitCompletedByTile({ progress, tileKey: "u1.reading-1" })?.unit.key).toBe("u1")
    })
  })

  describe("異常系", () => {
    it("ユニットが終わっていなければ null", () => {
      const progress = resolve([complete("u1.reading-1", "2026-12-04T01:00:00Z")])

      expect(findUnitCompletedByTile({ progress, tileKey: "u1.reading-1" })).toBeNull()
    })

    it("定義に無いキーなら null", () => {
      const progress = resolve([
        complete("u1.reading-1", "2026-12-04T01:00:00Z"),
        complete("u1.vocabulary-1", "2026-12-04T02:00:00Z"),
      ])

      expect(findUnitCompletedByTile({ progress, tileKey: "removed.reading-9" })).toBeNull()
    })
  })
})

describe("listCompletedUnits", () => {
  describe("正常系", () => {
    it("全部のマスが埋まったユニットだけを定義の順に返す", () => {
      const progress = resolve([
        complete("u1.reading-1", "2026-12-04T01:00:00Z"),
        complete("u1.vocabulary-1", "2026-12-04T02:00:00Z"),
        complete("u2.reading-1", "2026-12-04T03:00:00Z"),
      ])

      expect(listCompletedUnits({ progress }).map((unit) => unit.unit.key)).toEqual(["u1"])
    })
  })

  describe("異常系", () => {
    it("何も埋まっていなければ空", () => {
      expect(listCompletedUnits({ progress: resolve() })).toEqual([])
    })
  })
})
