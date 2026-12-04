import { buildExportTargets } from "../src/targets"

describe("buildExportTargets", () => {
  describe("正常系", () => {
    it("引数なしでは全部のポーズの 240px・480px とジャンプのシートを書き出す", () => {
      expect(buildExportTargets().map((target) => target.file)).toEqual([
        "lumi-cheer-240.webp",
        "lumi-cheer-480.webp",
        "lumi-idle-240.webp",
        "lumi-idle-480.webp",
        "lumi-jump-240.webp",
        "lumi-jump-480.webp",
        "motion/lumi-jump-sheet.webp",
      ])
    })

    it("--only で指定したポーズだけを書き出す", () => {
      expect(buildExportTargets(["idle"]).map((target) => target.file)).toEqual(["lumi-idle-240.webp", "lumi-idle-480.webp"])
      expect(buildExportTargets(["jump-sheet"]).map((target) => target.file)).toEqual(["motion/lumi-jump-sheet.webp"])
    })

    it("240px の静止画は 12KB、480px は 32KB、シートは 130KB を上限にする", () => {
      const targets = buildExportTargets()
      expect(targets.find((target) => target.file === "lumi-idle-240.webp")?.maxBytes).toBe(12 * 1024)
      expect(targets.find((target) => target.file === "lumi-idle-480.webp")?.maxBytes).toBe(32 * 1024)
      expect(targets.find((target) => target.file === "motion/lumi-jump-sheet.webp")?.maxBytes).toBe(130 * 1024)
    })
  })

  describe("異常系", () => {
    it("--only に書き出し先に無い名前があれば止める", () => {
      expect(() => buildExportTargets(["idle", "idel"])).toThrow()
    })
  })
})
