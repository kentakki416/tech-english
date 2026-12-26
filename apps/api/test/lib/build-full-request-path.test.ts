import { buildFullRequestPath } from "../../src/lib/build-full-request-path"

describe("buildFullRequestPath", () => {
  describe("正常系", () => {
    it("router に入る前（baseUrl が空）は req.path をそのまま返す", () => {
      expect(buildFullRequestPath({ baseUrl: "", path: "/api/attempt/99999999" })).toBe("/api/attempt/99999999")
    })

    it("router の中では mount のパスを前に付ける", () => {
      expect(buildFullRequestPath({ baseUrl: "/api/attempt", path: "/99999999" })).toBe("/api/attempt/99999999")
      expect(buildFullRequestPath({ baseUrl: "/api/trial", path: "/passage/119/grade" })).toBe("/api/trial/passage/119/grade")
    })

    it("router の / のルートは末尾の / を付けず mount のパスだけを返す（境界値）", () => {
      expect(buildFullRequestPath({ baseUrl: "/api/user", path: "/" })).toBe("/api/user")
    })

    it("mount の口に末尾の / を付けた要求は、router に入る前も / を落として mount のパスを返す", () => {
      expect(buildFullRequestPath({ baseUrl: "", path: "/api/user/" })).toBe("/api/user")
    })

    it("mount の下のパスの末尾の / も落とす", () => {
      expect(buildFullRequestPath({ baseUrl: "/api/attempt", path: "/1/" })).toBe("/api/attempt/1")
    })

    it("router に入る前の / は / のまま返す（境界値）", () => {
      expect(buildFullRequestPath({ baseUrl: "", path: "/" })).toBe("/")
    })
  })
})
