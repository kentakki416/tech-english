/**
 * NODE_ENV と SHOW_DESIGN_MENU を vars に差し替えてモジュールを読み直し、isDesignGalleryEnabled の結果を返す
 */
const loadIsDesignGalleryEnabled = async (vars: { NODE_ENV: string, SHOW_DESIGN_MENU?: string }): Promise<boolean> => {
  // env は読み込んだときに 1 回だけ検証して固まるので、env を替えるたびにモジュールを読み直す
  vi.resetModules()
  vi.stubEnv("NODE_ENV", vars.NODE_ENV)
  vi.stubEnv("SHOW_DESIGN_MENU", vars.SHOW_DESIGN_MENU)
  const { isDesignGalleryEnabled } = await import("@/features/design-gallery/design-gallery-visibility")
  return isDesignGalleryEnabled()
}

describe("isDesignGalleryEnabled", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  describe("正常系", () => {
    it("development では SHOW_DESIGN_MENU が無くても出す", async () => {
      expect(await loadIsDesignGalleryEnabled({ NODE_ENV: "development" })).toBe(true)
    })

    it("本番のビルドでも SHOW_DESIGN_MENU=true なら出す", async () => {
      expect(await loadIsDesignGalleryEnabled({ NODE_ENV: "production", SHOW_DESIGN_MENU: "true" })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("本番のビルドで SHOW_DESIGN_MENU が無ければ出さない", async () => {
      expect(await loadIsDesignGalleryEnabled({ NODE_ENV: "production" })).toBe(false)
    })

    it("本番のビルドで SHOW_DESIGN_MENU=false なら出さない", async () => {
      expect(await loadIsDesignGalleryEnabled({ NODE_ENV: "production", SHOW_DESIGN_MENU: "false" })).toBe(false)
    })

    it("本番のビルドで SHOW_DESIGN_MENU が空なら出さない（起動は止めない）", async () => {
      expect(await loadIsDesignGalleryEnabled({ NODE_ENV: "production", SHOW_DESIGN_MENU: "" })).toBe(false)
    })

    it("テストの実行（NODE_ENV=test）では出さない", async () => {
      expect(await loadIsDesignGalleryEnabled({ NODE_ENV: "test" })).toBe(false)
    })
  })
})
