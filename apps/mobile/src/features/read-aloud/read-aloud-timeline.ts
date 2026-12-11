/**
 * web（apps/web/src/features/read-aloud/read-aloud-timeline.ts）と同じ。変えるときは両方を変える
 * （web と mobile で共有するクライアントのパッケージが無いので写している）
 */

import type { AttemptBlock, GetAttemptAudioResponse, PassageSegmentResponse } from "@repo/api-schema"

type ReadyAudio = Extract<GetAttemptAudioResponse, { status: "ready" }>

type TextRange = {
  end: number
  start: number
}

/**
 * 1 語の時刻と、ハイライトするセグメントの添字の範囲 [segmentStart, segmentEnd)
 */
export type TimelineWord = {
  endMs: number
  segmentEnd: number
  segmentStart: number
  startMs: number
}

export type TimelinePart = {
  durationMs: number
  url: string
  /**
   * 時刻の昇順（Polly の順）
   */
  words: TimelineWord[]
}

export type TimelineBlock = {
  blockIndex: number
  /**
   * パートの長さの合計
   */
  durationMs: number
  parts: TimelinePart[]
}

export type ReadAloudTimeline = {
  /**
   * 読み上げるブロック（コードブロックと、パートの無いブロックは含めない）を本文の順に
   */
  blocks: TimelineBlock[]
  totalDurationMs: number
}

/**
 * positionMs はパートの先頭からのミリ秒
 */
export type ReadAloudPosition = {
  blockIndex: number
  mode: "all" | "block"
  partIndex: number
  positionMs: number
}

/**
 * パート・ブロックの長さ（durationMs）を合計する
 */
const sumDurations = (items: { durationMs: number }[]): number => items.reduce((sum, item) => sum + item.durationMs, 0)

/**
 * 2 つの文字の範囲 [start, end) が重なるかを返す
 */
const isOverlapping = (left: TextRange, right: TextRange): boolean => left.start < right.end && right.start < left.end

/**
 * 本文のブロックのセグメントごとに、元の本文（blocks[].text）での位置 [start, end) を求める
 */
const buildSegmentRanges = (segments: PassageSegmentResponse[]): TextRange[] => {
  let textOffset = 0
  return segments.map((segment) => {
    /**
     * api はインラインコードのセグメントからバッククォートを除いて返すので、code は 2 文字を足す（順に連結すると text に戻る）
     */
    const segmentLength = segment.text.length + (segment.kind === "code" ? 2 : 0)
    const segmentRange = { end: textOffset + segmentLength, start: textOffset }
    textOffset += segmentLength
    return segmentRange
  })
}

/**
 * 読み上げの単語の位置 [startOffset, endOffset)（blocks[].text 上の UTF-16 の位置）と重なる、単語・インラインコードのセグメントの添字の範囲を返す。
 * 空白・記号だけと重なるもの（無いはず）は null にして、ハイライトしない
 */
const convertOffsetsToSegmentRange = (
  segments: PassageSegmentResponse[],
  segmentRanges: TextRange[],
  offsets: TextRange,
): { segmentEnd: number, segmentStart: number } | null => {
  let firstSegmentIndex = -1
  let lastSegmentIndex = -1
  segments.forEach((segment, index) => {
    if (segment.kind !== "word" && segment.kind !== "code") return
    const segmentRange = segmentRanges[index]
    if (segmentRange === undefined || !isOverlapping(segmentRange, offsets)) return
    if (firstSegmentIndex === -1) firstSegmentIndex = index
    lastSegmentIndex = index
  })
  return firstSegmentIndex === -1 ? null : { segmentEnd: lastSegmentIndex + 1, segmentStart: firstSegmentIndex }
}

/**
 * 挑戦の本文（blocks）と読み上げの音声のマニフェストから、再生に使う時刻表（ブロックごとのパートの URL と長さ、単語ごとの時刻とハイライトするセグメント）を作る。
 * マニフェストの block_index が範囲外・コードブロックのものと、パートが 0 のブロックは含めず、blockIndex の昇順に並べる。
 * 単語は位置がセグメントに重ならないものを捨てる（時刻表から抜けるだけで、その単語の間は前の単語のハイライトが残る）
 */
export const buildReadAloudTimeline = (blocks: AttemptBlock[], audio: ReadyAudio): ReadAloudTimeline => {
  const timelineBlocks = audio.blocks
    .flatMap((manifestBlock): TimelineBlock[] => {
      const block = blocks[manifestBlock.block_index]
      if (block === undefined || block.type === "code" || manifestBlock.parts.length === 0) return []
      const segmentRanges = buildSegmentRanges(block.segments)
      const parts = manifestBlock.parts.map((part): TimelinePart => ({
        durationMs: part.duration_ms,
        url: part.url,
        words: part.words.flatMap(([startMs, endMs, startOffset, endOffset]): TimelineWord[] => {
          const segmentRange = convertOffsetsToSegmentRange(block.segments, segmentRanges, { end: endOffset, start: startOffset })
          return segmentRange === null ? [] : [{ endMs, segmentEnd: segmentRange.segmentEnd, segmentStart: segmentRange.segmentStart, startMs }]
        }),
      }))
      return [{ blockIndex: manifestBlock.block_index, durationMs: sumDurations(parts), parts }]
    })
    .sort((left, right) => left.blockIndex - right.blockIndex)
  return { blocks: timelineBlocks, totalDurationMs: sumDurations(timelineBlocks) }
}

/**
 * 再生位置（パートの先頭からのミリ秒）で読んでいる単語の添字を返す。startMs が位置以下の最後の単語を二分探索で引き、最初の単語より前は -1
 */
export const findWordIndexAt = (words: TimelineWord[], positionMs: number): number => {
  let low = 0
  let high = words.length - 1
  let foundIndex = -1
  while (low <= high) {
    const middle = Math.floor((low + high) / 2)
    const word = words[middle]
    if (word !== undefined && word.startMs <= positionMs) {
      foundIndex = middle
      low = middle + 1
    } else {
      high = middle - 1
    }
  }
  return foundIndex
}

/**
 * ブロックの中のパート（partIndex）の再生位置（positionMs）を、ブロックの先頭からのミリ秒にする
 */
export const calculateBlockPositionMs = (block: TimelineBlock, partIndex: number, positionMs: number): number =>
  sumDurations(block.parts.slice(0, partIndex)) + positionMs

/**
 * 読み上げのミニプレーヤーの進み（0〜1）を返す。全文の再生（mode が all）は本文全体の中での位置、段落の再生（block）はそのブロックの中での位置。
 * ブロックが時刻表に無ければ 0
 */
export const calculateReadAloudProgress = (timeline: ReadAloudTimeline, position: ReadAloudPosition): number => {
  const blockOrder = timeline.blocks.findIndex(block => block.blockIndex === position.blockIndex)
  const block = timeline.blocks[blockOrder]
  if (block === undefined) return 0
  const blockPositionMs = calculateBlockPositionMs(block, position.partIndex, position.positionMs)
  const [elapsedMs, totalMs] = position.mode === "block"
    ? [blockPositionMs, block.durationMs]
    : [sumDurations(timeline.blocks.slice(0, blockOrder)) + blockPositionMs, timeline.totalDurationMs]
  return totalMs > 0 ? Math.min(Math.max(elapsedMs / totalMs, 0), 1) : 0
}
