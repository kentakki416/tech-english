import type { SpeechMark, SpeechTextType } from "../../lib/audio"

export type SynthesizeInput = {
  /**
   * 課金された文字数を記録する（月の上限の集計用）。課金されるリクエスト（Polly の音声と単語の時刻）が成功するたびにその文字数で呼び、
   * ほかのリクエストが失敗して throw するときも、成功した分は先に記録する
   */
  recordBilledCharacters: (characters: number) => Promise<void>
  /**
   * 読み上げ用テキスト（POLLY_MAX_BILLED_CHARACTERS 以下）
   */
  text: string
  /**
   * text の形式。省略すると text（プレーンテキスト）
   */
  textType?: SpeechTextType
  voiceId: string
}

export type SynthesizeResult = {
  /**
   * mp3
   */
  audio: Buffer
  /**
   * 音声と単語の時刻の 2 リクエストの課金文字数の合計
   */
  billedCharacters: number
  /**
   * 単語の時刻。start / end は input.text の UTF-8 のバイト位置
   */
  marks: SpeechMark[]
}

export type SynthesizeAudioResult = {
  /**
   * mp3
   */
  audio: Buffer
  /**
   * 課金文字数（mp3 の 1 リクエスト分）
   */
  billedCharacters: number
}

export interface TtsClient {
  /**
   * 音声と単語の時刻を作る（読み上げ）。SDK が throw したエラー（リトライ後の throttling / 5xx、資格情報・権限の誤りなど）と、
   * recordBilledCharacters のエラーはそのまま伝播する
   */
  synthesize(input: SynthesizeInput): Promise<SynthesizeResult>
  /**
   * 単語の時刻を作らずに mp3 だけを作り、成功したら課金文字数で recordBilledCharacters を呼ぶ。エラーの伝播は synthesize と同じ
   */
  synthesizeAudio(input: SynthesizeInput): Promise<SynthesizeAudioResult>
}
