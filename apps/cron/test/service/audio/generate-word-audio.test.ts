import type { Storage } from "@repo/storage"

import { FakeTtsClient, type SynthesizeInput, type TtsClient } from "../../../src/client/polly"
import { buildWordAudioKey, calculateWordTextHash } from "../../../src/lib/audio"
import type {
  AudioSynthesisUsageRepository,
  ClaimedWordAudio,
  StarterVocabularyPronunciationSource,
  StarterVocabularyRepository,
  WordAudioClaimOutcome,
  WordAudioClaimResult,
  WordAudioRepository,
} from "../../../src/repository"
import { generateWordAudio, type GenerateWordAudioInput } from "../../../src/service/audio"

const NOW = new Date("2026-10-14T03:00:00.000Z")

const VOICE_ID = "Joanna"

/**
 * generating で確保した、前の mp3 の無い見出し語（escape hatch）を作る。overrides で項目を上書きする
 */
const buildClaim = (overrides: Partial<ClaimedWordAudio> = {}): ClaimedWordAudio => ({
  claimedStatus: "generating",
  generationStartedAt: NOW,
  id: 7,
  lemma: "escape hatch",
  previousAudioKey: null,
  ...overrides,
})

/**
 * generateWordAudio の入力（1 回 300 語・月の上限 1,800,000 文字・voice は VOICE_ID）を作る。overrides で項目を上書きする
 */
const buildInput = (overrides: Partial<GenerateWordAudioInput> = {}): GenerateWordAudioInput => ({
  maxWordsPerRun: 300,
  monthlyCharacterLimit: 1_800_000,
  voiceId: VOICE_ID,
  ...overrides,
})

/**
 * Repository の偽物を作る。claimTargets は options.claims（既定は buildClaim() の 1 件）、completeClaim は options.completeResult（既定は ready）、
 * 今月の課金文字数は options.usedCharacters（既定は 0）、最初の束の行は options.pronunciationSources（既定は無し）を返す
 */
const createFakeRepo = (options: {
  claims?: ClaimedWordAudio[]
  completeResult?: WordAudioClaimResult
  pronunciationSources?: StarterVocabularyPronunciationSource[]
  usedCharacters?: number
} = {}) => {
  const wordAudioRepository = {
    claimTargets: vi.fn<WordAudioRepository["claimTargets"]>(async () => options.claims ?? [buildClaim()]),
    completeClaim: vi.fn<WordAudioRepository["completeClaim"]>(async () => options.completeResult ?? "ready"),
    releaseClaim: vi.fn<WordAudioRepository["releaseClaim"]>(async () => undefined),
    releaseStaleGenerating: vi.fn<WordAudioRepository["releaseStaleGenerating"]>(async () => 0),
  } satisfies WordAudioRepository
  const audioSynthesisUsageRepository = {
    record: vi.fn<AudioSynthesisUsageRepository["record"]>(async () => undefined),
    sumCharactersSinceFromPrimary: vi.fn<AudioSynthesisUsageRepository["sumCharactersSinceFromPrimary"]>(async () => options.usedCharacters ?? 0),
  } satisfies AudioSynthesisUsageRepository
  const starterVocabularyRepository = {
    findPronunciationSources: vi.fn<StarterVocabularyRepository["findPronunciationSources"]>(async () => options.pronunciationSources ?? []),
  } satisfies Pick<StarterVocabularyRepository, "findPronunciationSources">
  return { audioSynthesisUsageRepository, starterVocabularyRepository, wordAudioRepository }
}

/**
 * Polly のように、mp3 の 1 リクエスト分の課金文字数（テキストの長さ）を recordBilledCharacters で記録する音声合成（中身は FakeTtsClient）
 */
class BilledFakeTtsClient implements TtsClient {
  private _fake = new FakeTtsClient()

  /**
   * FakeTtsClient の読み上げの結果をそのまま返す（課金文字数は記録しない）
   */
  public async synthesize(input: SynthesizeInput) {
    return this._fake.synthesize(input)
  }

  /**
   * mp3 の 1 リクエスト分として、テキストの長さを記録してから、FakeTtsClient の mp3 を課金文字数つきで返す
   */
  public async synthesizeAudio(input: SynthesizeInput) {
    await input.recordBilledCharacters(input.text.length)
    return { audio: (await this._fake.synthesizeAudio(input)).audio, billedCharacters: input.text.length }
  }
}

/**
 * synthesizeAudio が error を throw する音声合成の偽物を作る
 */
const createFailingTtsClient = (error: Error): TtsClient => ({
  synthesize: vi.fn(),
  synthesizeAudio: vi.fn(async () => {
    throw error
  }),
})

/**
 * save・delete を記録する mp3 の保存先の偽物を作る。save は `/media/{key}` を返す
 */
const createFakeStorage = () => ({
  delete: vi.fn<Storage["delete"]>(async () => undefined),
  save: vi.fn<Storage["save"]>(async (key) => `/media/${key}`),
})

/**
 * generateWordAudio の deps（保存先の偽物・音声合成・NOW を返す時計）を作る。音声合成の既定は FakeTtsClient
 */
const createDeps = (ttsClient: TtsClient = new FakeTtsClient()) => ({ audioStorage: createFakeStorage(), now: () => NOW, ttsClient })

/**
 * call 回目の completeClaim に渡された生成の結果を返す。呼ばれていなければ throw する
 */
const readOutcome = (repo: ReturnType<typeof createFakeRepo>, call = 0): WordAudioClaimOutcome => {
  const outcome = repo.wordAudioRepository.completeClaim.mock.calls[call]?.[1]
  if (!outcome) throw new Error("completeClaim was not called")
  return outcome
}

const KEY = buildWordAudioKey(calculateWordTextHash({ speechText: "escape hatch", voiceId: VOICE_ID }))

describe("generateWordAudio", () => {
  describe("正常系", () => {
    it("30 分前より前の generating を回収してから、maxWordsPerRun 語を確保する（失敗の上限は 3）", async () => {
      const repo = createFakeRepo({ claims: [] })

      const result = await generateWordAudio(buildInput({ maxWordsPerRun: 50 }), repo, createDeps())

      const staleBefore = new Date("2026-10-14T02:30:00.000Z")
      expect(repo.wordAudioRepository.releaseStaleGenerating).toHaveBeenCalledWith(staleBefore)
      expect(repo.wordAudioRepository.claimTargets).toHaveBeenCalledWith({ limit: 50, maxAttempts: 3, now: NOW, staleBefore, voiceId: VOICE_ID })
      expect(result).toEqual({ failedCount: 0, isMonthlyLimitReached: false, lostClaimCount: 0, readyCount: 0, retryLaterCount: 0 })
    })

    it("見出し語のまま（プレーンテキスト）mp3 だけを作り、words/{text_hash}.mp3 に保存して ready の結果を書く", async () => {
      const repo = createFakeRepo()
      const deps = createDeps()
      const synthesizeAudio = vi.spyOn(deps.ttsClient, "synthesizeAudio")

      const result = await generateWordAudio(buildInput(), repo, deps)

      expect(repo.starterVocabularyRepository.findPronunciationSources).toHaveBeenCalledWith(["escape hatch"])
      expect(synthesizeAudio).toHaveBeenCalledWith(expect.objectContaining({ text: "escape hatch", textType: "text", voiceId: VOICE_ID }))
      expect(deps.audioStorage.save).toHaveBeenCalledWith(KEY, expect.any(Buffer))
      expect(readOutcome(repo)).toEqual({
        audioKey: KEY,
        billedCharacters: 0,
        kind: "ready",
        textHash: calculateWordTextHash({ speechText: "escape hatch", voiceId: VOICE_ID }),
        voiceId: VOICE_ID,
      })
      expect(repo.wordAudioRepository.completeClaim).toHaveBeenCalledWith(buildClaim(), expect.anything(), NOW)
      expect(result.readyCount).toBe(1)
    })

    it("最初の束で大文字の略語は SSML（sub の alias）で音声合成に渡し、text_hash と保存キーもその文から作る", async () => {
      const repo = createFakeRepo({
        claims: [buildClaim({ lemma: "lgtm" })],
        pronunciationSources: [{ lemma: "lgtm", partOfSpeech: "熟語", surface: "LGTM" }],
      })
      const deps = createDeps()
      const synthesizeAudio = vi.spyOn(deps.ttsClient, "synthesizeAudio")

      await generateWordAudio(buildInput(), repo, deps)

      const ssml = "<speak><sub alias=\"L G T M\">lgtm</sub></speak>"
      expect(synthesizeAudio).toHaveBeenCalledWith(expect.objectContaining({ text: ssml, textType: "ssml", voiceId: VOICE_ID }))
      const textHash = calculateWordTextHash({ speechText: ssml, voiceId: VOICE_ID })
      expect(readOutcome(repo)).toEqual(expect.objectContaining({ audioKey: buildWordAudioKey(textHash), kind: "ready", textHash }))
    })

    it("課金文字数を word_audio_id と時刻つきで記録する（fake は課金されないので記録しない）", async () => {
      const billed = createFakeRepo()
      await generateWordAudio(buildInput(), billed, createDeps(new BilledFakeTtsClient()))
      const fake = createFakeRepo()
      await generateWordAudio(buildInput(), fake, createDeps())

      expect(billed.audioSynthesisUsageRepository.record.mock.calls).toEqual([[{ characters: 12, now: NOW, target: { wordAudioId: 7 } }]])
      expect(readOutcome(billed)).toEqual(expect.objectContaining({ billedCharacters: 12 }))
      expect(fake.audioSynthesisUsageRepository.record).not.toHaveBeenCalled()
    })

    it("voice の変更で作り直して ready にしたら、前の mp3 を消す（キーが同じなら消さない）", async () => {
      const repo = createFakeRepo({
        claims: [
          buildClaim({ claimedStatus: "ready", previousAudioKey: "words/old.mp3" }),
          buildClaim({ claimedStatus: "ready", id: 8, previousAudioKey: KEY }),
        ],
      })
      const deps = createDeps()

      await generateWordAudio(buildInput(), repo, deps)

      expect(deps.audioStorage.delete.mock.calls).toEqual([["words/old.mp3"]])
    })

    it("月の上限ちょうど（今月の合計 + 音声合成に渡す文の文字数 = 上限）なら作る（境界値）", async () => {
      const repo = createFakeRepo({ usedCharacters: 100 })

      const result = await generateWordAudio(buildInput({ monthlyCharacterLimit: 100 + "escape hatch".length }), repo, createDeps())

      expect(result).toEqual(expect.objectContaining({ isMonthlyLimitReached: false, readyCount: 1 }))
    })

    it("SSML で渡す語（lgtm）は、見出し語ではなく SSML の文字数で月の上限を見込む（ちょうどなら作り、1 少なければ止める）", async () => {
      const ssmlLength = "<speak><sub alias=\"L G T M\">lgtm</sub></speak>".length
      const buildLgtmRepo = () => createFakeRepo({
        claims: [buildClaim({ lemma: "lgtm" })],
        pronunciationSources: [{ lemma: "lgtm", partOfSpeech: "熟語", surface: "LGTM" }],
        usedCharacters: 100,
      })

      const atLimit = await generateWordAudio(buildInput({ monthlyCharacterLimit: 100 + ssmlLength }), buildLgtmRepo(), createDeps())
      const overLimit = await generateWordAudio(buildInput({ monthlyCharacterLimit: 100 + ssmlLength - 1 }), buildLgtmRepo(), createDeps())

      expect(atLimit).toEqual(expect.objectContaining({ isMonthlyLimitReached: false, readyCount: 1 }))
      expect(overLimit).toEqual(expect.objectContaining({ isMonthlyLimitReached: true, readyCount: 0 }))
    })
  })

  describe("異常系", () => {
    it("今月の合計 + 音声合成に渡す文の文字数が月の上限を超えるなら、その語と残りの確保を外して止める（音声合成を呼ばない）", async () => {
      const claims = [buildClaim(), buildClaim({ id: 8, lemma: "cache" })]
      const repo = createFakeRepo({ claims, usedCharacters: 100 })
      const deps = createDeps(new BilledFakeTtsClient())
      const synthesizeAudio = vi.spyOn(deps.ttsClient, "synthesizeAudio")

      const result = await generateWordAudio(buildInput({ monthlyCharacterLimit: 100 + "escape hatch".length - 1 }), repo, deps)

      expect(result).toEqual(expect.objectContaining({ isMonthlyLimitReached: true, readyCount: 0 }))
      expect(repo.wordAudioRepository.releaseClaim.mock.calls).toEqual([[claims[0]], [claims[1]]])
      expect(synthesizeAudio).not.toHaveBeenCalled()
      expect(repo.wordAudioRepository.completeClaim).not.toHaveBeenCalled()
    })

    it("一時的な失敗（throttling など）は失敗の outcome（上限 3）にして、次の語は続ける", async () => {
      const repo = createFakeRepo({ claims: [buildClaim(), buildClaim({ id: 8, lemma: "cache" })], completeResult: "retry_later" })
      const throttled = Object.assign(new Error("Rate exceeded"), { name: "ThrottlingException" })

      const result = await generateWordAudio(buildInput(), repo, createDeps(createFailingTtsClient(throttled)))

      expect(readOutcome(repo)).toEqual({ error: "ThrottlingException: Rate exceeded", kind: "failed", maxAttempts: 3 })
      expect(repo.wordAudioRepository.completeClaim).toHaveBeenCalledTimes(2)
      expect(result.retryLaterCount).toBe(2)
    })

    it("設定の誤り（権限が無い）は、その語の確保を失敗回数を増やさずに外して throw する", async () => {
      const repo = createFakeRepo({ claims: [buildClaim(), buildClaim({ id: 8, lemma: "cache" })] })
      const denied = Object.assign(new Error("not authorized"), { name: "AccessDeniedException" })

      await expect(generateWordAudio(buildInput(), repo, createDeps(createFailingTtsClient(denied)))).rejects.toBe(denied)
      expect(repo.wordAudioRepository.releaseClaim.mock.calls).toEqual([[buildClaim()]])
      expect(repo.wordAudioRepository.completeClaim).not.toHaveBeenCalled()
    })

    it("確保が取り直されていた（lost_claim）ら数えるだけで、前の mp3 は消さない", async () => {
      const repo = createFakeRepo({ claims: [buildClaim({ claimedStatus: "ready", previousAudioKey: "words/old.mp3" })], completeResult: "lost_claim" })
      const deps = createDeps()

      const result = await generateWordAudio(buildInput(), repo, deps)

      expect(result.lostClaimCount).toBe(1)
      expect(deps.audioStorage.delete).not.toHaveBeenCalled()
    })

    it("前の mp3 を消せなくても（一時的な失敗）warn だけで続ける。保存先の設定の誤りは throw する", async () => {
      const claims = [buildClaim({ claimedStatus: "ready", previousAudioKey: "words/old.mp3" })]
      const temporary = createDeps()
      temporary.audioStorage.delete.mockRejectedValueOnce(Object.assign(new Error("slow down"), { name: "SlowDown" }))
      const fatal = createDeps()
      const noBucket = Object.assign(new Error("no bucket"), { name: "NoSuchBucket" })
      fatal.audioStorage.delete.mockRejectedValueOnce(noBucket)

      await expect(generateWordAudio(buildInput(), createFakeRepo({ claims }), temporary)).resolves.toEqual(expect.objectContaining({ readyCount: 1 }))
      await expect(generateWordAudio(buildInput(), createFakeRepo({ claims }), fatal)).rejects.toBe(noBucket)
    })
  })
})
