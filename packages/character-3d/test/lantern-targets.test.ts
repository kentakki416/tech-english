import { buildLanternTable, buildLanternTargets, LANTERN_SHEET_FRAME, LANTERN_STILL_FRAME } from "../src/lantern/lantern-targets"

describe("buildLanternTargets", () => {
  describe("正常系", () => {
    it("閉じた籠と開いた籠の 240px・480px と、開くシートを書き出す", () => {
      expect(buildLanternTargets().map((target) => target.file)).toEqual([
        "firefly-cage-closed-240.webp",
        "firefly-cage-closed-480.webp",
        "firefly-cage-opened-240.webp",
        "firefly-cage-opened-480.webp",
        "firefly-cage-open-sheet.webp",
      ])
    })

    it("--only に firefly-cage が無ければ書き出さない", () => {
      expect(buildLanternTargets(["idle"])).toEqual([])
      expect(buildLanternTargets(["firefly-cage"])).toHaveLength(5)
    })

    it("240px の静止画は 12KB、480px は 32KB、シートは 200KB を上限にする", () => {
      const targets = buildLanternTargets()
      expect(targets.find((target) => target.file === "firefly-cage-opened-240.webp")?.maxBytes).toBe(12 * 1024)
      expect(targets.find((target) => target.file === "firefly-cage-opened-480.webp")?.maxBytes).toBe(32 * 1024)
      expect(targets.find((target) => target.kind === "lantern-sheet")?.maxBytes).toBe(200 * 1024)
    })
  })
})

describe("buildLanternTable", () => {
  const table = buildLanternTable()

  describe("正常系", () => {
    it("シートの枠と静止画の枠は下端（台）がそろい、倍率を boxScale で渡す", () => {
      expect(LANTERN_SHEET_FRAME.bottom).toBe(LANTERN_STILL_FRAME.bottom)
      expect(table.boxScale).toBeCloseTo(LANTERN_SHEET_FRAME.size / LANTERN_STILL_FRAME.size, 3)
    })

    it("籠の口の高さを、静止画とシートの枠の上からの割合で渡す", () => {
      expect(table.mouthRatio).toBe(0.358)
      expect(table.sheetMouthRatio).toBe(0.642)
    })

    it("M2-6 が読むキーがある", () => {
      expect(Object.keys(table)).toEqual(expect.arrayContaining(["boxScale", "durationMs", "frameCount", "frameSize", "mouthRatio", "sheetMouthRatio"]))
    })
  })
})
