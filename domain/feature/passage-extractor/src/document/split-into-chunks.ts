import type { PassageBlock, PassageChunk } from "@repo/domain"

import { PASSAGE_MAX_WORDS, PASSAGE_MIN_WORDS, SECTION_HEADING_MAX_DEPTH } from "./const"
import { calculateContentHash } from "./content-hash"
import type { DocumentBlock } from "./convert-mdast-to-blocks"
import { countEnglishWords, findRejectReasons } from "./passage-rules"

/**
 * 切り分けの途中の塊。sectionTitle は塊が属する節の先頭の見出し（無ければ null）。
 * partNumber は長い節を分けたときの何番目の塊か（分けていない節は 1）
 */
type Unit = {
  blocks: DocumentBlock[]
  partNumber: number
  sectionTitle: string | null
  wordCount: number
}

/**
 * ブロックが節の区切りにする見出し（深さが SECTION_HEADING_MAX_DEPTH 以下）かを判定する
 */
const isSectionHeading = (block: DocumentBlock): boolean =>
  block.type === "heading" && block.headingDepth !== undefined && block.headingDepth <= SECTION_HEADING_MAX_DEPTH

/**
 * ブロックの列から切り分けの途中の塊を作り、英単語数を数えておく
 */
const buildUnit = (blocks: DocumentBlock[], sectionTitle: string | null, partNumber = 1): Unit => ({
  blocks,
  partNumber,
  sectionTitle,
  wordCount: countEnglishWords(blocks),
})

/**
 * 節の区切りにする見出し（isSectionHeading）の前で区切って節の列にする。最初の見出しより前のブロックも 1 つの節にする
 */
const groupIntoSections = (blocks: DocumentBlock[]): Unit[] => {
  const sections: DocumentBlock[][] = []
  for (const block of blocks) {
    const currentSection = sections[sections.length - 1]
    if (!currentSection || isSectionHeading(block)) {
      sections.push([block])
      continue
    }
    currentSection.push(block)
  }
  return sections.map((sectionBlocks) => {
    const [firstBlock] = sectionBlocks
    return buildUnit(sectionBlocks, firstBlock && isSectionHeading(firstBlock) ? firstBlock.text : null)
  })
}

/**
 * PASSAGE_MAX_WORDS を超える節を、ブロックを前から足して超える手前で分ける。分けた後ろの塊も同じ sectionTitle を持ち、
 * partNumber で何番目かを区別する。1 ブロックで上限を超えるものはそのまま残す（too_long で本文候補から外れる）
 */
const splitLongSection = (section: Unit): Unit[] => {
  if (section.wordCount <= PASSAGE_MAX_WORDS) return [section]
  const blockGroups: DocumentBlock[][] = []
  let currentBlocks: DocumentBlock[] = []
  let currentWordCount = 0
  for (const block of section.blocks) {
    const blockWordCount = countEnglishWords([block])
    if (currentBlocks.length > 0 && currentWordCount + blockWordCount > PASSAGE_MAX_WORDS) {
      blockGroups.push(currentBlocks)
      currentBlocks = []
      currentWordCount = 0
    }
    currentBlocks.push(block)
    currentWordCount += blockWordCount
  }
  if (currentBlocks.length > 0) blockGroups.push(currentBlocks)
  return blockGroups.map((blocks, index) => buildUnit(blocks, section.sectionTitle, index + 1))
}

/**
 * 前から順に、今の塊が PASSAGE_MIN_WORDS 未満で、次の塊を足しても PASSAGE_MAX_WORDS 以下なら結合する
 */
const mergeShortUnits = (units: Unit[]): Unit[] => {
  const merged: Unit[] = []
  for (const unit of units) {
    const lastMergedUnit = merged[merged.length - 1]
    if (lastMergedUnit && lastMergedUnit.wordCount < PASSAGE_MIN_WORDS && lastMergedUnit.wordCount + unit.wordCount <= PASSAGE_MAX_WORDS) {
      merged[merged.length - 1] = {
        blocks: [...lastMergedUnit.blocks, ...unit.blocks],
        partNumber: lastMergedUnit.partNumber,
        sectionTitle: lastMergedUnit.sectionTitle ?? unit.sectionTitle,
        wordCount: lastMergedUnit.wordCount + unit.wordCount,
      }
      continue
    }
    merged.push(unit)
  }
  return merged
}

/**
 * ブロックから見出しの深さと項目の見出しの印を除き、PassageBlock の形にする
 */
const convertToPassageBlock = ({ headingDepth: _headingDepth, isListItemLabel: _isListItemLabel, ...block }: DocumentBlock): PassageBlock => block

/**
 * 本文候補のタイトルを決める。塊の中の最初の見出し → 節の見出し → 文書のタイトルの順。
 * 長い節を分けた 2 つめ以降の塊で、塊の中に見出しが無ければ「 (2)」のように番号を付ける
 */
const buildChunkTitle = (unit: Unit, firstHeadingText: string | undefined, documentTitle: string): string => {
  if (firstHeadingText !== undefined) return firstHeadingText
  const title = unit.sectionTitle ?? documentTitle
  // 同じ見出しの本文候補が並ばないように番号を付ける。収集では、下書き・公開済みと同じ見出しの塊を作らないため、
  // 番号が無いと前の塊に下書きがあるときに後ろの塊が作られない
  return unit.partNumber > 1 ? `${title} (${unit.partNumber})` : title
}

/**
 * 切り分けの途中の塊を本文候補の形にする。ブロックを PassageBlock の形にし、ハッシュ・条件を満たさない理由・タイトルを付ける
 */
const buildChunk = (unit: Unit, documentTitle: string): PassageChunk => {
  const blocks = unit.blocks.map(convertToPassageBlock)
  // 項目の見出し（「Details」など）は同じ文書に何度も出て、題にすると同じ題の塊が並ぶため、題に使わない
  const firstHeading = unit.blocks.find((block) => block.type === "heading" && block.isListItemLabel !== true)
  return {
    blocks,
    contentHash: calculateContentHash(blocks),
    rejectReasons: findRejectReasons(blocks),
    title: buildChunkTitle(unit, firstHeading?.text, documentTitle),
    wordCount: unit.wordCount,
  }
}

/**
 * 文書のブロック列を、見出し単位で区切って PASSAGE_MIN_WORDS〜PASSAGE_MAX_WORDS 語を目安に塊に切り分ける。条件を満たさない塊も rejectReasons つきで返す
 */
export const splitIntoChunks = (blocks: DocumentBlock[], documentTitle: string): PassageChunk[] => {
  const sections = groupIntoSections(blocks)
  const units = sections.flatMap(splitLongSection)
  return mergeShortUnits(units).map((unit) => buildChunk(unit, documentTitle))
}
