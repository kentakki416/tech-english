import { renderHook } from "@testing-library/react"

/**
 * Web Audio のノード（Gain・Oscillator）の偽物を作る。connect は渡した先をそのまま返す
 */
const buildAudioNode = () => ({
  connect: vi.fn((target: unknown) => target),
  frequency: { setValueAtTime: vi.fn() },
  gain: { exponentialRampToValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), setValueAtTime: vi.fn() },
  start: vi.fn(),
  stop: vi.fn(),
  type: "",
})

/**
 * useSoundEffects を、モジュールを読み直して取り出す（AudioContext は 1 つをモジュールに持つので、テストごとに読み直す）
 */
const loadUseSoundEffects = async () => (await import("@/libs/sound-effects")).useSoundEffects

/**
 * AudioContext を偽物に差し替え、その偽物と、オシレーターを作るモックを返す
 */
const stubAudioContext = () => {
  const createOscillator = vi.fn(buildAudioNode)
  const AudioContextMock = vi.fn(function AudioContextMock(this: Record<string, unknown>) {
    this.createGain = vi.fn(buildAudioNode)
    this.createOscillator = createOscillator
    this.currentTime = 0
    this.destination = {}
    this.state = "running"
  })
  vi.stubGlobal("AudioContext", AudioContextMock)
  return { AudioContextMock, createOscillator }
}

describe("useSoundEffects", () => {
  beforeEach(() => {
    vi.resetModules()
    window.localStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  describe("正常系", () => {
    it("ページで操作した後は、AudioContext を 1 つ作り、マスの点灯の 2 音と着地の 1 音を鳴らす", async () => {
      const { AudioContextMock, createOscillator } = stubAudioContext()
      vi.stubGlobal("navigator", { ...window.navigator, userActivation: { hasBeenActive: true } })
      const { result } = renderHook(await loadUseSoundEffects())

      result.current.prepareAudioContext()
      result.current.playTileLight()
      result.current.playLanding()

      expect(AudioContextMock).toHaveBeenCalledTimes(1)
      expect(createOscillator).toHaveBeenCalledTimes(3)
    })
  })

  describe("異常系", () => {
    it("ページでまだ操作していなければ、AudioContext を作らず鳴らさない", async () => {
      const { AudioContextMock } = stubAudioContext()
      vi.stubGlobal("navigator", { ...window.navigator, userActivation: { hasBeenActive: false } })
      const { result } = renderHook(await loadUseSoundEffects())

      result.current.prepareAudioContext()
      result.current.playTileLight()

      expect(AudioContextMock).not.toHaveBeenCalled()
    })

    it("効果音をオフにしていれば、操作の後でも AudioContext を作らない", async () => {
      const { AudioContextMock } = stubAudioContext()
      vi.stubGlobal("navigator", { ...window.navigator, userActivation: { hasBeenActive: true } })
      window.localStorage.setItem("tech-english:vocabulary-sound", "off")
      const { result } = renderHook(await loadUseSoundEffects())

      result.current.prepareAudioContext()
      result.current.playTileLight()

      expect(AudioContextMock).not.toHaveBeenCalled()
    })
  })
})
