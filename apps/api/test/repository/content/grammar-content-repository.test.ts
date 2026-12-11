import { PackageGrammarContentRepository } from "../../../src/repository/content/grammar-content-repository"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"

/**
 * テスト用のカタログの PackageGrammarContentRepository を作る。includeDrafts で下書きの章も見せるかを決める
 */
const buildRepository = (includeDrafts: boolean) =>
  new PackageGrammarContentRepository({ catalog: buildGrammarCatalogFixture(), includeDrafts })

describe("PackageGrammarContentRepository", () => {
  describe("findSection", () => {
    describe("正常系", () => {
      it("公開した章の節を返す", async () => {
        expect(await buildRepository(false).findSection("alpha.two")).toMatchObject({ chapterKey: "alpha", key: "alpha.two", name: "two" })
      })

      it("下書きを含めるなら、下書きの章の節も返す", async () => {
        expect(await buildRepository(true).findSection("beta.one")).toMatchObject({ key: "beta.one", status: "draft" })
      })
    })

    describe("異常系", () => {
      it("下書きを含めないなら、下書きの章の節は null（無い節と区別しない）", async () => {
        expect(await buildRepository(false).findSection("beta.one")).toBeNull()
      })

      it("無いキーは null", async () => {
        expect(await buildRepository(true).findSection("alpha.nothing")).toBeNull()
      })
    })
  })

  describe("findTest", () => {
    describe("正常系", () => {
      it("公開した章の章末テストを返す", async () => {
        expect(await buildRepository(false).findTest("alpha")).toMatchObject({ chapterKey: "alpha", key: "alpha.test" })
      })
    })

    describe("異常系", () => {
      it("下書きを含めないなら、下書きの章は null", async () => {
        expect(await buildRepository(false).findTest("beta")).toBeNull()
      })

      it("無い章は null", async () => {
        expect(await buildRepository(true).findTest("nothing")).toBeNull()
      })
    })
  })

  describe("getCatalog", () => {
    describe("正常系", () => {
      it("下書きを含めないなら公開した章だけ、含めるなら全部の章を本の順で返す", async () => {
        /**
         * カタログの章のキーを、部・章の順に並べて返す
         */
        const listChapterKeys = async (includeDrafts: boolean) =>
          (await buildRepository(includeDrafts).getCatalog()).parts.flatMap((part) => part.chapters.map((chapter) => chapter.key))

        expect(await listChapterKeys(false)).toEqual(["alpha"])
        expect(await listChapterKeys(true)).toEqual(["alpha", "beta", "gamma"])
      })
    })
  })
})
