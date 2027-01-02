import { Readable } from "node:stream"

import type { SynthesizeSpeechCommand, SynthesizeSpeechCommandOutput } from "@aws-sdk/client-polly"

import { isPollyVoiceId, PollyTtsClient } from "../../../src/client/polly"

/**
 * bytes を返す Polly の AudioStream の偽物（Readable に transformToByteArray などを足したもの）を作る
 */
const createAudioStream = (bytes: Uint8Array): NonNullable<SynthesizeSpeechCommandOutput["AudioStream"]> =>
  Object.assign(Readable.from([Buffer.from(bytes)]), {
    transformToByteArray: async () => bytes,
    transformToString: async (encoding?: string) => Buffer.from(bytes).toString(encoding as BufferEncoding | undefined),
    transformToWebStream: () => {
      throw new Error("transformToWebStream is not used")
    },
  })

const MP3_BYTES = new Uint8Array([0xff, 0xfb, 0x18, 0xc0, 0x00])

const MARKS_NDJSON = [
  "{\"time\":6,\"type\":\"word\",\"start\":0,\"end\":7,\"value\":\"Effects\"}",
  "{\"time\":373,\"type\":\"word\",\"start\":8,\"end\":11,\"value\":\"run\"}",
].join("\n")

/**
 * Polly の SDK の send の偽物を作る。mp3 のリクエストには MP3_BYTES、単語の時刻のリクエストには MARKS_NDJSON を、課金文字数 17 で返す。overrides で応答の項目を上書きする
 */
const createFakeSend = (overrides: { audio?: Partial<SynthesizeSpeechCommandOutput>; marks?: Partial<SynthesizeSpeechCommandOutput> } = {}) =>
  vi.fn(async (command: SynthesizeSpeechCommand): Promise<SynthesizeSpeechCommandOutput> => {
    if (command.input.OutputFormat === "mp3") {
      return { $metadata: {}, AudioStream: createAudioStream(MP3_BYTES), ContentType: "audio/mpeg", RequestCharacters: 17, ...overrides.audio }
    }
    return {
      $metadata: {},
      AudioStream: createAudioStream(new TextEncoder().encode(MARKS_NDJSON)),
      ContentType: "application/x-json-stream",
      RequestCharacters: 17,
      ...overrides.marks,
    }
  })

/**
 * send の偽物を渡した PollyTtsClient を作る
 */
const createClient = (send: ReturnType<typeof createFakeSend>) => new PollyTtsClient({ send })

const recordBilledCharacters = vi.fn(async (_characters: number) => undefined)

describe("PollyTtsClient", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe("正常系", () => {
    it("音声（mp3）と単語の時刻（json・word）を別々に、Neural・text・指定の voice で 2 回呼ぶ", async () => {
      const send = createFakeSend()

      await createClient(send).synthesize({ recordBilledCharacters, text: "Effects run", voiceId: "Joanna" })

      expect(send).toHaveBeenCalledTimes(2)
      const inputs = send.mock.calls.map(([command]) => command.input)
      expect(inputs).toEqual(expect.arrayContaining([
        { Engine: "neural", OutputFormat: "mp3", Text: "Effects run", TextType: "text", VoiceId: "Joanna" },
        {
          Engine: "neural",
          OutputFormat: "json",
          SpeechMarkTypes: ["word"],
          Text: "Effects run",
          TextType: "text",
          VoiceId: "Joanna",
        },
      ]))
      expect(inputs.every((input) => input.SampleRate === undefined)).toBe(true)
    })

    it("mp3 のバイト列・parse した単語の時刻・2 つの RequestCharacters の合計を返す", async () => {
      const send = createFakeSend({ marks: { RequestCharacters: 20 } })

      const result = await createClient(send).synthesize({ recordBilledCharacters, text: "Effects run", voiceId: "Joanna" })

      expect(result.audio).toEqual(Buffer.from(MP3_BYTES))
      expect(result.marks).toEqual([
        { end: 7, start: 0, time: 6, value: "Effects" },
        { end: 11, start: 8, time: 373, value: "run" },
      ])
      expect(result.billedCharacters).toBe(37)
    })

    it("2 つのリクエストの課金文字数を 1 つずつ recordBilledCharacters で記録する", async () => {
      const send = createFakeSend({ marks: { RequestCharacters: 20 } })

      await createClient(send).synthesize({ recordBilledCharacters, text: "Effects run", voiceId: "Joanna" })

      expect(recordBilledCharacters.mock.calls.map(([characters]) => characters)).toEqual([17, 20])
    })

    it("RequestCharacters が無ければ 0 として足す", async () => {
      const send = createFakeSend({ audio: { RequestCharacters: undefined }, marks: { RequestCharacters: undefined } })

      const result = await createClient(send).synthesize({ recordBilledCharacters, text: "Effects run", voiceId: "Joanna" })

      expect(result.billedCharacters).toBe(0)
    })
  })

  describe("異常系", () => {
    it("AudioStream が無ければ throw", async () => {
      const send = createFakeSend({ audio: { AudioStream: undefined } })

      await expect(createClient(send).synthesize({ recordBilledCharacters, text: "Effects run", voiceId: "Joanna" })).rejects.toThrow(
        "Polly returned no AudioStream",
      )
    })

    it("単語の時刻のリクエストだけが失敗したら、成功した音声の分を記録してから単語の時刻のエラーを throw する", async () => {
      const throttling = Object.assign(new Error("Rate exceeded"), { name: "ThrottlingException" })
      const send = vi.fn(async (command: SynthesizeSpeechCommand): Promise<SynthesizeSpeechCommandOutput> => {
        if (command.input.OutputFormat === "mp3") {
          return { $metadata: {}, AudioStream: createAudioStream(MP3_BYTES), RequestCharacters: 17 }
        }
        throw throttling
      })

      await expect(new PollyTtsClient({ send }).synthesize({ recordBilledCharacters, text: "Effects run", voiceId: "Joanna" }))
        .rejects.toBe(throttling)

      expect(recordBilledCharacters.mock.calls.map(([characters]) => characters)).toEqual([17])
    })

    it("recordBilledCharacters が throw したらそのまま伝播する", async () => {
      const dbError = new Error("connection terminated")
      recordBilledCharacters.mockRejectedValueOnce(dbError)

      await expect(createClient(createFakeSend()).synthesize({ recordBilledCharacters, text: "Effects run", voiceId: "Joanna" }))
        .rejects.toBe(dbError)
    })

    it("SDK のエラーはそのまま伝播する", async () => {
      const send = vi.fn(async () => {
        throw Object.assign(new Error("Rate exceeded"), { name: "ThrottlingException" })
      })

      await expect(new PollyTtsClient({ send }).synthesize({ recordBilledCharacters, text: "a", voiceId: "Joanna" }))
        .rejects.toThrow("Rate exceeded")
    })
  })
})

describe("PollyTtsClient.synthesizeAudio", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe("正常系", () => {
    it("mp3 だけを Neural・text・指定の voice で 1 回呼び、課金文字数を記録して mp3 を返す", async () => {
      const send = createFakeSend({ audio: { RequestCharacters: 6 } })

      const result = await createClient(send).synthesizeAudio({ recordBilledCharacters, text: "resilient", voiceId: "Joanna" })

      expect(send).toHaveBeenCalledTimes(1)
      expect(send.mock.calls[0]?.[0].input).toEqual({ Engine: "neural", OutputFormat: "mp3", Text: "resilient", TextType: "text", VoiceId: "Joanna" })
      expect(recordBilledCharacters.mock.calls).toEqual([[6]])
      expect(result).toEqual({ audio: Buffer.from(MP3_BYTES), billedCharacters: 6 })
    })

    it("textType が ssml なら、SSML のまま TextType: ssml で渡す", async () => {
      const send = createFakeSend()
      const ssml = "<speak><sub alias=\"L G T M\">lgtm</sub></speak>"

      await createClient(send).synthesizeAudio({ recordBilledCharacters, text: ssml, textType: "ssml", voiceId: "Joanna" })

      expect(send.mock.calls[0]?.[0].input).toEqual({ Engine: "neural", OutputFormat: "mp3", Text: ssml, TextType: "ssml", VoiceId: "Joanna" })
    })
  })

  describe("異常系", () => {
    it("SDK のエラーはそのまま伝播し、課金を記録しない", async () => {
      const send = vi.fn(async () => {
        throw Object.assign(new Error("Rate exceeded"), { name: "ThrottlingException" })
      })

      await expect(new PollyTtsClient({ send }).synthesizeAudio({ recordBilledCharacters, text: "a", voiceId: "Joanna" }))
        .rejects.toThrow("Rate exceeded")
      expect(recordBilledCharacters).not.toHaveBeenCalled()
    })

    it("AudioStream が無ければ、課金を記録してから throw する（リクエストは課金されている）", async () => {
      const send = createFakeSend({ audio: { AudioStream: undefined, RequestCharacters: 6 } })

      await expect(createClient(send).synthesizeAudio({ recordBilledCharacters, text: "resilient", voiceId: "Joanna" }))
        .rejects.toThrow("Polly returned no AudioStream")
      expect(recordBilledCharacters.mock.calls).toEqual([[6]])
    })
  })
})

describe("isPollyVoiceId", () => {
  describe("正常系", () => {
    it.each(["Joanna", "Matthew", "Ruth"])("%s は Polly の voice", (value) => {
      expect(isPollyVoiceId(value)).toBe(true)
    })
  })

  describe("異常系", () => {
    it.each(["", "joanna", "NotAVoice"])("%j は Polly の voice ではない", (value) => {
      expect(isPollyVoiceId(value)).toBe(false)
    })
  })
})
