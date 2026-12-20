import { parseExportPassagesArgs, parseImportPassagesArgs } from "../../../src/lib/passage-transfer"

describe("parseExportPassagesArgs", () => {
  describe("正常系", () => {
    it("--out だけなら公開中の問題すべて（passageIds は null）", () => {
      expect(parseExportPassagesArgs(["--out=/tmp/passages.json"])).toEqual({ outPath: "/tmp/passages.json", passageIds: null })
    })

    it("--passage-ids をカンマで区切って数値にし、重複を除く", () => {
      expect(parseExportPassagesArgs(["--out=a.json", "--passage-ids=3, 1,3"])).toEqual({ outPath: "a.json", passageIds: [3, 1] })
    })
  })

  describe("異常系", () => {
    it("--out が無ければ throw する", () => {
      expect(() => parseExportPassagesArgs([])).toThrow("--out=<path> is required")
    })

    it.each(["abc", "1,,2", "0", "-1", "1.5"])("--passage-ids=%s は throw する", (value) => {
      expect(() => parseExportPassagesArgs(["--out=a.json", `--passage-ids=${value}`])).toThrow("--passage-ids must be comma-separated positive integers")
    })

    it("未知のフラグ・位置引数は throw する", () => {
      expect(() => parseExportPassagesArgs(["--out=a.json", "--apply"])).toThrow()
      expect(() => parseExportPassagesArgs(["--out=a.json", "1"])).toThrow()
    })
  })
})

describe("parseImportPassagesArgs", () => {
  describe("正常系", () => {
    it("--apply が無ければ確かめるだけ（apply は false）", () => {
      expect(parseImportPassagesArgs(["--file=a.json"])).toEqual({ apply: false, filePath: "a.json", target: null })
    })

    it("--apply と --target を読む", () => {
      expect(parseImportPassagesArgs(["--file=a.json", "--apply", "--target=localhost:5433/db"]))
        .toEqual({ apply: true, filePath: "a.json", target: "localhost:5433/db" })
    })
  })

  describe("異常系", () => {
    it("--file が無ければ throw する", () => {
      expect(() => parseImportPassagesArgs(["--apply"])).toThrow("--file=<path> is required")
    })

    it("--target の無い --apply は throw する", () => {
      expect(() => parseImportPassagesArgs(["--file=a.json", "--apply"])).toThrow("--apply needs --target=<user@host:port/db>")
    })

    it("未知のフラグ・位置引数は throw する", () => {
      expect(() => parseImportPassagesArgs(["--file=a.json", "--force"])).toThrow()
      expect(() => parseImportPassagesArgs(["--file=a.json", "b.json"])).toThrow()
    })
  })
})
