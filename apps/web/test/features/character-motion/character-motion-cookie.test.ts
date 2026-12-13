import { readIsCharacterMotionStopped, saveIsCharacterMotionStopped } from "@/features/character-motion/character-motion-cookie"

const { cookieStore } = vi.hoisted(() => ({
  cookieStore: { delete: vi.fn(), get: vi.fn(), set: vi.fn() },
}))

vi.mock("next/headers", () => ({ cookies: async () => cookieStore }))

describe("character-motion-cookie", () => {
  afterEach(() => {
    cookieStore.delete.mockReset()
    cookieStore.get.mockReset()
    cookieStore.set.mockReset()
  })

  describe("正常系", () => {
    it("cookie が still のときだけ、動きを止める設定がオンと読む", async () => {
      cookieStore.get.mockReturnValue({ value: "still" })
      expect(await readIsCharacterMotionStopped()).toBe(true)
      expect(cookieStore.get).toHaveBeenCalledWith("app_character_motion")

      cookieStore.get.mockReturnValue(undefined)
      expect(await readIsCharacterMotionStopped()).toBe(false)
    })

    it("オンにすると、JS から読めない 400 日の cookie を全部のパスに置く", async () => {
      await saveIsCharacterMotionStopped(true)

      expect(cookieStore.set).toHaveBeenCalledWith("app_character_motion", "still", expect.objectContaining({
        httpOnly: true,
        maxAge: 60 * 60 * 24 * 400,
        path: "/",
        sameSite: "lax",
      }))
      expect(cookieStore.delete).not.toHaveBeenCalled()
    })

    it("オフにすると cookie を消す", async () => {
      await saveIsCharacterMotionStopped(false)

      expect(cookieStore.delete).toHaveBeenCalledWith("app_character_motion")
      expect(cookieStore.set).not.toHaveBeenCalled()
    })
  })

  describe("異常系", () => {
    it("cookie が still 以外の値なら、動きを止める設定はオフと読む", async () => {
      cookieStore.get.mockReturnValue({ value: "1" })

      expect(await readIsCharacterMotionStopped()).toBe(false)
    })
  })
})
