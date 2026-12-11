import { AUDIO_STATUSES } from "../const/audio"
import type { AudioStatus, PassageAudio, PassageAudioManifest, SentenceClip } from "../types/audio"
import type { Passage } from "../types/passage"

/**
 * 文字列が音声の状態（AUDIO_STATUSES）のどれかかを判定し、AudioStatus に絞り込む
 */
export const isAudioStatus = (value: string): value is AudioStatus =>
  (AUDIO_STATUSES as readonly string[]).includes(value)

/**
 * 問題の音声を画面に出すときの状態を決める（admin と利用者で共通）。音声が無ければ pending、ready 以外はその状態をそのまま返す。
 * ready でも、問題が公開中でないとき・音声の更新より後に公開し直されたとき・マニフェストが無いときは pending を返す
 */
export const resolveAudioStatus = (
  audio: Pick<PassageAudio, "manifest" | "status" | "updatedAt"> | null,
  passage: Pick<Passage, "publishedAt" | "status">,
): AudioStatus => {
  if (!audio) return "pending"
  if (audio.status !== "ready") return audio.status
  /**
   * 非公開に戻した問題は published_at が残り、下書きのまま本文を直せるので、updated_at と published_at の比較では
   * 直した後の本文に古いマニフェストが重なってしまう。再公開すると生成タスクが本文の hash を確かめて ready に戻す（本文が同じなら作り直さない）
   */
  if (passage.status !== "published") return "pending"
  /**
   * 音声を作った（または生成タスクが本文の同一を確かめた）後に公開し直された（updated_at < published_at）ときは、本文が変わってマニフェストの位置が
   * ずれているかもしれないので、生成タスクが次の実行で作り直すか確かめるまで（最大 1 時間）pending にする。
   * voice の変更・作り直しの依頼で生成タスクが ready のまま作り直している間（generation_started_at がある）は、生成タスクが updated_at を進めないので
   * ready のまま前のマニフェストを返す
   */
  return audio.manifest && passage.publishedAt && audio.updatedAt >= passage.publishedAt ? "ready" : "pending"
}

/**
 * 音声の状態を、利用者に見せる状態に変える。generating も「準備中」の pending にし、それ以外はそのまま返す
 */
export const convertToUserAudioStatus = (status: AudioStatus): Exclude<AudioStatus, "generating"> =>
  status === "generating" ? "pending" : status

/**
 * 1 文を読み上げる音声の区間（パートのキーと開始・終了のミリ秒）を、読み上げのマニフェストから、ブロックの [startOffset, endOffset) に収まる単語の区間として求める。
 * 単語の位置はブロックの本文上の UTF-16 の位置（PassageAudioManifest と同じ）。範囲の境目にかかる単語は含めない。
 * ブロックが無い・単語が無い・範囲の単語が 2 つのパートにまたがる（3,000 文字を超えるブロックを分けた境目。まれ）ときは null
 */
export const buildSentenceClip = (
  manifest: PassageAudioManifest,
  location: { blockIndex: number; endOffset: number; startOffset: number },
): SentenceClip | null => {
  const block = manifest.blocks.find((item) => item.blockIndex === location.blockIndex)
  if (!block) return null
  const wordsInRange = block.parts.flatMap((part) =>
    part.words
      .filter(([, , start, end]) => start >= location.startOffset && end <= location.endOffset)
      .map((word) => ({ key: part.key, word })),
  )
  const firstWord = wordsInRange[0]
  const lastWord = wordsInRange[wordsInRange.length - 1]
  if (!firstWord || !lastWord || firstWord.key !== lastWord.key) return null
  return { endMs: lastWord.word[1], key: firstWord.key, startMs: firstWord.word[0] }
}
