import {
  type PollyClient,
  SynthesizeSpeechCommand,
  type SynthesizeSpeechCommandOutput,
  VoiceId,
} from "@aws-sdk/client-polly"

import { parseSpeechMarks } from "./parse-speech-marks"
import type { SynthesizeAudioResult, SynthesizeInput, SynthesizeResult, TtsClient } from "./tts-client"

/**
 * PollyTtsClient が使う SDK の部分
 */
export type PollySendApi = Pick<PollyClient, "send">

/**
 * 文字列が Polly の voice の ID（SDK の VoiceId の値）かを判定する
 */
export const isPollyVoiceId = (value: string): value is VoiceId => (Object.values(VoiceId) as string[]).includes(value)

/**
 * Polly の応答の AudioStream をバイト列に読み切る。AudioStream が無ければ throw する
 */
const readAudioStream = async (stream: SynthesizeSpeechCommandOutput["AudioStream"]): Promise<Uint8Array> => {
  if (!stream) throw new Error("Polly returned no AudioStream")
  return stream.transformToByteArray()
}

/**
 * Amazon Polly の SynthesizeSpeech（Neural）で音声と単語の時刻を作る。
 *
 * - 音声（mp3）と単語の時刻（Speech Marks の word）は別々のリクエストで、どちらも課金される
 * - 一時的なエラー（throttling・5xx）は SDK のリトライに任せ、ここでは再試行しない
 */
export class PollyTtsClient implements TtsClient {
  private _polly: PollySendApi

  constructor(polly: PollySendApi) {
    this._polly = polly
  }

  /**
   * Polly に音声（mp3）と単語の時刻（Speech Marks の word）を同時に頼み、mp3・単語の時刻・2 リクエストの課金文字数の合計を返す
   */
  public async synthesize(input: SynthesizeInput): Promise<SynthesizeResult> {
    const baseCommandInput = this._buildBaseInput(input)
    // 片方が失敗しても、成功した方は課金されているので記録してから throw する（Promise.all だと成功した方の文字数を取れない）
    const responses = await Promise.allSettled([
      this._polly.send(new SynthesizeSpeechCommand({ ...baseCommandInput, OutputFormat: "mp3" })),
      this._polly.send(new SynthesizeSpeechCommand({ ...baseCommandInput, OutputFormat: "json", SpeechMarkTypes: ["word"] })),
    ])
    for (const response of responses) {
      if (response.status === "fulfilled") await input.recordBilledCharacters(response.value.RequestCharacters ?? 0)
    }
    const [audioResult, marksResult] = responses
    if (audioResult.status === "rejected") throw audioResult.reason
    if (marksResult.status === "rejected") throw marksResult.reason
    const audioResponse = audioResult.value
    const marksResponse = marksResult.value
    const [audioBytes, speechMarksBytes] = await Promise.all([
      readAudioStream(audioResponse.AudioStream),
      readAudioStream(marksResponse.AudioStream),
    ])
    return {
      audio: Buffer.from(audioBytes),
      billedCharacters: (audioResponse.RequestCharacters ?? 0) + (marksResponse.RequestCharacters ?? 0),
      marks: parseSpeechMarks(new TextDecoder().decode(speechMarksBytes)),
    }
  }

  public async synthesizeAudio(input: SynthesizeInput): Promise<SynthesizeAudioResult> {
    const response = await this._polly.send(new SynthesizeSpeechCommand({ ...this._buildBaseInput(input), OutputFormat: "mp3" }))
    const billedCharacters = response.RequestCharacters ?? 0
    await input.recordBilledCharacters(billedCharacters)
    return { audio: Buffer.from(await readAudioStream(response.AudioStream)), billedCharacters }
  }

  /**
   * 音声と単語の時刻のリクエストに共通の SynthesizeSpeech の入力（Neural の engine・テキストとその形式〈既定はプレーンテキスト〉・voice）を作る
   */
  private _buildBaseInput(input: SynthesizeInput) {
    // voice は確かめずに VoiceId として渡す（不正な値は Polly が ValidationException で返す）。
    // SampleRate は指定しない（Neural の mp3 の既定は 24000 Hz）
    return { Engine: "neural", Text: input.text, TextType: input.textType ?? "text", VoiceId: input.voiceId as VoiceId } as const
  }
}
