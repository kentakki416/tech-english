import type { PassageAudioManifest } from "@repo/domain"

/**
 * 1 パートの mp3 の保存キー（passages/{passageId}/{textHash}/{blockIndex}-{partIndex}.mp3）を作る。
 * revision があれば、ディレクトリを {textHash}-r{revision} にする
 */
export const buildAudioKey = (input: {
  blockIndex: number
  partIndex: number
  passageId: number
  revision?: number
  textHash: string
}): string => {
  // 本文と voice が変われば textHash も変わるので、CDN の長期キャッシュ〈1 年・immutable〉に古い音声が残らない。
  // hash が同じまま作り直すときは、同じキーに上書きすると作り直す前の音声が残るため、revision でキーを変える
  const directory = input.revision === undefined ? input.textHash : `${input.textHash}-r${input.revision}`
  return `passages/${input.passageId}/${directory}/${input.blockIndex}-${input.partIndex}.mp3`
}

/**
 * マニフェストの全パートの mp3 の保存キーを並べる。マニフェストが無ければ空
 */
const listAudioKeys = (manifest: PassageAudioManifest | null): string[] =>
  manifest ? manifest.blocks.flatMap((block) => block.parts.map((part) => part.key)) : []

/**
 * from のマニフェストの mp3 の保存キーのうち、keep のマニフェストに無いもの（使わなくなった mp3）を返す
 */
export const listUnusedAudioKeys = (from: PassageAudioManifest | null, keep: PassageAudioManifest | null): string[] => {
  const keptKeys = new Set(listAudioKeys(keep))
  return listAudioKeys(from).filter((key) => !keptKeys.has(key))
}
