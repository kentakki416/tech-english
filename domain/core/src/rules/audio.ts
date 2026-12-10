import { AUDIO_STATUSES } from "../const/audio"
import type { AudioStatus, PassageAudio, PassageAudioManifest, SentenceClip } from "../types/audio"
import type { Passage } from "../types/passage"

export const isAudioStatus = (value: string): value is AudioStatus =>
  (AUDIO_STATUSES as readonly string[]).includes(value)

/**
 * 表示する状態（admin と利用者で共通）。ready でも、次のときは本文が変わってマニフェストの位置がずれているかもしれないので pending として扱う。
 *
 * - 問題が公開中でない（非公開に戻した）：published_at は残り、下書きのまま本文を直せるので、updated_at と published_at の比較では
 *   直した後の本文に古いマニフェストが重なってしまう。再公開すると生成タスクが本文の hash を確かめて ready に戻す（本文が同じなら作り直さない）
 * - 音声を作った（または生成タスクが本文の同一を確かめた）後に公開し直された（updated_at < published_at）：生成タスクが次の実行で作り直すか確かめる。
 *   公開し直した直後は、本文が変わっていなくても生成タスクが確かめるまで（最大 1 時間）pending になる
 *
 * voice の変更・作り直しの依頼で生成タスクが ready のまま作り直している間（generation_started_at がある）は、生成タスクが updated_at を進めないので
 * ready のまま前のマニフェストを返す。generating はそのまま返す（admin 向け）。利用者向けには convertToUserAudioStatus で pending にする
 */
export const resolveAudioStatus = (
  audio: Pick<PassageAudio, "manifest" | "status" | "updatedAt"> | null,
  passage: Pick<Passage, "publishedAt" | "status">,
): AudioStatus => {
  if (!audio) return "pending"
  if (audio.status !== "ready") return audio.status
  if (passage.status !== "published") return "pending"
  return audio.manifest && passage.publishedAt && audio.updatedAt >= passage.publishedAt ? "ready" : "pending"
}

/**
 * 利用者には generating も「準備中」と見せる
 */
export const convertToUserAudioStatus = (status: AudioStatus): Exclude<AudioStatus, "generating"> =>
  status === "generating" ? "pending" : status

/**
 * 読み上げのマニフェストから、ブロックの [startOffset, endOffset) に収まる単語の区間を求める。
 * 単語の位置はブロックの本文上の UTF-16 の位置（PassageAudioManifest と同じ）。範囲の境目にかかる単語は含めない。
 * ブロックが無い・単語が無い・範囲の単語が 2 つのパートにまたがる（3,000 文字を超えるブロックを分けた境目。まれ）ときは null
 */
export const buildSentenceClip = (
  manifest: PassageAudioManifest,
  location: { blockIndex: number; endOffset: number; startOffset: number },
): SentenceClip | null => {
  const block = manifest.blocks.find((item) => item.blockIndex === location.blockIndex)
  if (!block) return null
  const hits = block.parts.flatMap((part) =>
    part.words
      .filter(([, , start, end]) => start >= location.startOffset && end <= location.endOffset)
      .map((word) => ({ key: part.key, word })),
  )
  const first = hits[0]
  const last = hits[hits.length - 1]
  if (!first || !last || first.key !== last.key) return null
  return { endMs: last.word[1], key: first.key, startMs: first.word[0] }
}
