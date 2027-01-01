import { renderHook } from "@testing-library/react"

/**
 * Web Audio のノード（Gain・Oscillator・BiquadFilter・Convolver）の偽物を作る。connect は渡した先をそのまま返す
 */
const buildAudioNode = () => ({
  connect: vi.fn((target: unknown) => target),
  frequency: { exponentialRampToValueAtTime: vi.fn(), setValueAtTime: vi.fn(), value: 0 },
  gain: { linearRampToValueAtTime: vi.fn(), setTargetAtTime: vi.fn(), setValueAtTime: vi.fn(), value: 1 },
  start: vi.fn(),
  stop: vi.fn(),
  type: "",
})

/**
 * AudioBuffer の偽物を作る（残響の素を書き込む）
 */
const buildAudioBuffer = (numberOfChannels: number, length: number) => {
  const channels = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
  return { getChannelData: (channel: number) => channels[channel], numberOfChannels }
}

/**
 * useSoundEffects を、モジュールを読み直して取り出す（AudioContext は 1 つをモジュールに持つので、テストごとに読み直す）
 */
const loadUseSoundEffects = async () => (await import("@/libs/sound-effects")).useSoundEffects

/**
 * AudioContext を偽物に差し替え、その偽物と、オシレーター・残響を作るモックを返す
 */
const stubAudioContext = () => {
  const createConvolver = vi.fn(buildAudioNode)
  const createOscillator = vi.fn(buildAudioNode)
  const AudioContextMock = vi.fn(function AudioContextMock(this: Record<string, unknown>) {
    this.createBiquadFilter = vi.fn(buildAudioNode)
    this.createBuffer = vi.fn(buildAudioBuffer)
    this.createConvolver = createConvolver
    this.createGain = vi.fn(buildAudioNode)
    this.createOscillator = createOscillator
    this.currentTime = 0
    this.destination = {}
    this.sampleRate = 8000
    this.state = "running"
  })
  vi.stubGlobal("AudioContext", AudioContextMock)
  return { AudioContextMock, createConvolver, createOscillator }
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
    it("ページで操作した後は、AudioContext と残響を 1 つずつ作り、マスの点灯と着地の音を鳴らす", async () => {
      const { AudioContextMock, createConvolver, createOscillator } = stubAudioContext()
      vi.stubGlobal("navigator", { ...window.navigator, userActivation: { hasBeenActive: true } })
      const { result } = renderHook(await loadUseSoundEffects())

      result.current.prepareAudioContext()
      result.current.playTileLight()
      result.current.playLanding()

      expect(AudioContextMock).toHaveBeenCalledTimes(1)
      expect(createConvolver).toHaveBeenCalledTimes(1)
      expect(createOscillator).toHaveBeenCalled()
    })

    it("レベルが上がった音は、4 音をベルの音（倍音 4 つ）で鳴らす", async () => {
      const { createOscillator } = stubAudioContext()
      vi.stubGlobal("navigator", { ...window.navigator, userActivation: { hasBeenActive: true } })
      const { result } = renderHook(await loadUseSoundEffects())

      result.current.playLevelUp()

      expect(createOscillator).toHaveBeenCalledTimes(16)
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
      result.current.playLevelUp()

      expect(AudioContextMock).not.toHaveBeenCalled()
    })
  })
})
