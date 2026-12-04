import { readFileSync } from "node:fs"
import path from "node:path"

const readPackageJson = (dir: string) => JSON.parse(readFileSync(path.resolve(__dirname, dir, "package.json"), "utf8")) as { dependencies?: Record<string, string>, devDependencies?: Record<string, string>, scripts?: Record<string, string> }

describe("書き出しの道具の境界", () => {
  describe("正常系", () => {
    it("build の script を持たない（turbo の build で書き出しが走らない）", () => {
      const pkg = readPackageJson("..")
      expect(pkg.scripts?.build).toBeUndefined()
      expect(pkg.scripts?.test).toBe("vitest run")
    })

    it("web の依存に three・playwright・esbuild・この package が無い", () => {
      const web = readPackageJson("../../../apps/web")
      const names = Object.keys({ ...web.dependencies, ...web.devDependencies })
      expect(names).not.toContain("three")
      expect(names).not.toContain("@types/three")
      expect(names).not.toContain("playwright")
      expect(names).not.toContain("esbuild")
      expect(names).not.toContain("@repo/character-3d")
    })
  })
})
