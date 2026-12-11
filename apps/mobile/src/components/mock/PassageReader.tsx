import { Ionicons } from "@expo/vector-icons"
import { Fragment, useMemo } from "react"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"

import { MOCK_COLORS, MOCK_FONTS } from "@/const/mock-theme"
import type { MockGlossaryEntry, MockPassageBlock } from "@/libs/mock-data"

import { lookUpDictionary, type Segment, segmentText } from "./passage-text"
import type { ReadAloudState } from "./ReadAloud"

export type WordCardContent = {
  lemma?: string
  meaningJa?: string
  noteJa?: string
  partOfSpeech?: string
  source: "dictionary" | "glossary" | "not_found"
  surface: string
}

const CODE_TOKEN_PATTERN = /(\/\/.*$)|("[^"]*")|\b(function|const|let|return|import|from|export)\b|\b([A-Za-z_]\w*)(?=\()/gm

/**
 * コードのブロックの中身を、コメント・文字列・キーワード・関数名で色を分けて表示する
 */
function HighlightedCode({ code }: { code: string }) {
  const nodes: React.ReactNode[] = []
  let plainTextStart = 0
  for (const match of code.matchAll(CODE_TOKEN_PATTERN)) {
    const index = match.index ?? 0
    nodes.push(code.slice(plainTextStart, index))
    const color = match[1] ? MOCK_COLORS.codeComment : match[2] ? MOCK_COLORS.codeString : match[3] ? MOCK_COLORS.codeKeyword : MOCK_COLORS.codeFn
    nodes.push(<Text key={index} style={{ color }}>{match[0]}</Text>)
    plainTextStart = index + match[0].length
  }
  nodes.push(code.slice(plainTextStart))
  return <Text style={styles.code}>{nodes}</Text>
}

/**
 * ブロックごとの段落番号を返す。見出しとコードは数えずに null にする（設問の "paragraph 1" と対応する）
 */
const numberParagraphs = (blocks: MockPassageBlock[]): (number | null)[] => {
  let count = 0
  return blocks.map(block => (block.type === "code" || block.type === "heading" ? null : ++count))
}

/**
 * セグメントのうち単語だけに offset からの通し番号を振り、単語以外は null にした配列を返す（読み上げ中の単語の位置と対応させる）
 */
const numberWords = (segments: Segment[], offset: number): (number | null)[] => {
  let nextWordNumber = offset
  return segments.map(segment => (segment.kind === "word" ? nextWordNumber++ : null))
}

/**
 * セグメントのうち単語の数を返す
 */
const countWords = (segments: Segment[]) => segments.filter(segment => segment.kind === "word").length

/**
 * モックの本文をブロックごとに表示する。単語を押すと用語集の語句か英和辞書の意味で onWordPress を呼び、長押しの間は段落の和訳を重ねる。
 * 段落の「訳」・再生のボタンで onToggleTranslation・onPlayBlock を呼び、根拠の引用（highlight）と読み上げ中の単語に印を付ける
 */
export function PassageReader({
  blocks,
  dictionary,
  fontSize = 17,
  glossary,
  hiddenGlossaryIds = [],
  highlight = null,
  isReadAloudAvailable = true,
  peekBlock = null,
  readAloud = null,
  showAllTranslations = false,
  translatedBlocks,
  onBlockLayout,
  onPeekEnd,
  onPeekStart,
  onPlayBlock,
  onToggleTranslation,
  onWordPress,
}: {
  blocks: MockPassageBlock[]
  dictionary: Record<string, string>
  fontSize?: number
  glossary: MockGlossaryEntry[]
  hiddenGlossaryIds?: number[]
  highlight?: { blockIndex: number, quote: string } | null
  isReadAloudAvailable?: boolean
  peekBlock?: number | null
  readAloud?: ReadAloudState | null
  showAllTranslations?: boolean
  translatedBlocks: Set<number>
  onBlockLayout?: (blockIndex: number, y: number) => void
  onPeekEnd?: () => void
  onPeekStart?: (blockIndex: number) => void
  onPlayBlock?: (blockIndex: number) => void
  onToggleTranslation?: (blockIndex: number) => void
  onWordPress?: (content: WordCardContent) => void
}) {
  const visibleGlossary = useMemo(() => glossary.filter(entry => !hiddenGlossaryIds.includes(entry.id)), [glossary, hiddenGlossaryIds])
  const paragraphNumbers = useMemo(() => numberParagraphs(blocks), [blocks])
  const lineHeight = Math.round(fontSize * 1.75)

  /**
   * 押された単語の意味で onWordPress を呼ぶ。用語集の語句ならその意味、それ以外は英和辞書を引き、見つからなければ not_found にする
   */
  const pressWord = (segment: Segment) => {
    const glossaryEntry = visibleGlossary.find(item => item.id === segment.glossaryId)
    if (glossaryEntry) {
      onWordPress?.({ lemma: glossaryEntry.lemma, meaningJa: glossaryEntry.meaningJa, noteJa: glossaryEntry.noteJa, partOfSpeech: glossaryEntry.partOfSpeech, source: "glossary", surface: segment.text })
      return
    }
    const dictionaryResult = lookUpDictionary(segment.text, dictionary)
    onWordPress?.(dictionaryResult ? { lemma: dictionaryResult.lemma, meaningJa: dictionaryResult.meaningJa, source: "dictionary", surface: segment.text } : { source: "not_found", surface: segment.text })
  }

  /**
   * セグメントを本文の文字として描く。単語は押す・長押しできるようにし、isHighlighted なら根拠のハイライトを、読み上げ中の単語には印を付ける。
   * wordOffset は segments の最初の単語の通し番号
   */
  const renderSegments = (segments: Segment[], blockIndex: number, isHighlighted = false, wordOffset = 0) => {
    const wordNumbers = numberWords(segments, wordOffset)
    const readingWordIndex = readAloud?.blockIndex === blockIndex ? readAloud.wordIndex : null
    return segments.map((segment, index) => {
      const highlightStyle = isHighlighted ? styles.highlight : undefined
      const readingStyle = wordNumbers[index] !== null && wordNumbers[index] === readingWordIndex ? styles.readingWord : undefined
      if (segment.kind === "code") {
        return <Text key={index} style={[styles.inlineCode, { fontSize: fontSize * 0.82 }]}>{segment.text}</Text>
      }
      if (segment.kind !== "word") {
        return <Text key={index} style={highlightStyle}>{segment.text}</Text>
      }
      /**
       * 単語は入れ子の <Text onPress> にする（RN の Text は選択範囲を取得できないため、単語単位で押させる）
       */
      return (
        <Text
          key={index}
          onLongPress={() => onPeekStart?.(blockIndex)}
          onPress={() => pressWord(segment)}
          onPressOut={onPeekEnd}
          style={[highlightStyle, readingStyle]}
        >
          {segment.text}
        </Text>
      )
    })
  }

  return (
    <View>
      {blocks.map((block, blockIndex) => {
        const isCode = block.type === "code"
        const isHeading = block.type === "heading"
        const isReadingBlock = readAloud?.blockIndex === blockIndex
        const isPlayingBlock = isReadingBlock && readAloud?.mode === "block" && readAloud.isPlaying
        /**
         * 読み上げ中の段落は、和訳を表示していても英文で出す（音声とハイライトを英文に合わせる）
         */
        const isTranslated = !isCode && !isReadingBlock && (showAllTranslations || translatedBlocks.has(blockIndex))
        const isPeeking = peekBlock === blockIndex && !isTranslated
        const quote = highlight?.blockIndex === blockIndex && block.text.includes(highlight.quote) ? highlight.quote : null

        return (
          <View key={blockIndex} onLayout={event => onBlockLayout?.(blockIndex, event.nativeEvent.layout.y)} style={styles.blockRow}>
            <View style={[styles.gutter, { paddingTop: isHeading ? 8 : 6 }]}>
              {isHeading && <Text style={styles.gutterText}>#</Text>}
              {paragraphNumbers[blockIndex] !== null && <Text style={styles.gutterText}>{paragraphNumbers[blockIndex]}</Text>}
              {!isCode && onToggleTranslation && (
                <Pressable
                  accessibilityLabel={isTranslated ? "英文に戻す" : "この段落を和訳で表示"}
                  hitSlop={8}
                  onPress={() => onToggleTranslation(blockIndex)}
                  style={[styles.translateButton, isTranslated && styles.translateButtonActive]}
                >
                  <Text style={[styles.translateButtonText, isTranslated && { color: MOCK_COLORS.amber }]}>訳</Text>
                </Pressable>
              )}
              {!isCode && onPlayBlock && (
                <Pressable
                  accessibilityLabel={isPlayingBlock ? "この段落の読み上げを一時停止" : "この段落を読み上げ"}
                  disabled={!isReadAloudAvailable}
                  hitSlop={8}
                  onPress={() => onPlayBlock(blockIndex)}
                  style={[styles.playBlockButton, isReadingBlock && styles.translateButtonActive, !isReadAloudAvailable && { opacity: 0.3 }]}
                >
                  <Ionicons color={isReadingBlock ? MOCK_COLORS.amber : MOCK_COLORS.fgMuted} name={isPlayingBlock ? "pause" : "play"} size={10} />
                </Pressable>
              )}
            </View>

            <View style={styles.blockBody}>
              {isCode ? (
                <ScrollView horizontal style={styles.codeBlock}>
                  <HighlightedCode code={block.text} />
                </ScrollView>
              ) : isTranslated ? (
                <Text style={[styles.translation, isHeading && { fontWeight: "600" }, { fontSize: fontSize * 0.92, lineHeight: Math.round(fontSize * 1.8) }]}>
                  {segmentText(block.translationJa ?? "", []).map((segment, index) =>
                    segment.kind === "code"
                      ? <Text key={index} style={[styles.inlineCode, { fontSize: fontSize * 0.78 }]}>{segment.text}</Text>
                      : <Fragment key={index}>{segment.text}</Fragment>)}
                </Text>
              ) : (
                <View>
                  <Text
                    onLongPress={() => onPeekStart?.(blockIndex)}
                    onPressOut={onPeekEnd}
                    style={[
                      isHeading ? styles.heading : styles.paragraph,
                      isHeading ? { fontSize: fontSize * 1.45, lineHeight: Math.round(fontSize * 1.8) } : { fontSize, lineHeight },
                    ]}
                  >
                    {quote ? (
                      <QuotedSegments
                        blockIndex={blockIndex}
                        glossary={visibleGlossary}
                        quote={quote}
                        renderSegments={renderSegments}
                        text={block.text}
                      />
                    ) : (
                      renderSegments(segmentText(block.text, visibleGlossary), blockIndex)
                    )}
                  </Text>
                  {isPeeking && (
                    <View pointerEvents="none" style={styles.peek}>
                      <Text style={[styles.translation, { fontSize: fontSize * 0.92, lineHeight: Math.round(fontSize * 1.8) }]}>{block.translationJa}</Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          </View>
        )
      })}
    </View>
  )
}

/**
 * 根拠の引用（quote）を含む段落を、前・根拠・後の 3 つに分けて描き、根拠をハイライトする。
 * 分けても読み上げ中の単語の位置が通しで合うよう、単語の通し番号をずらして渡す
 */
function QuotedSegments({
  blockIndex,
  glossary,
  quote,
  renderSegments,
  text,
}: {
  blockIndex: number
  glossary: MockGlossaryEntry[]
  quote: string
  renderSegments: (segments: Segment[], blockIndex: number, isHighlighted?: boolean, wordOffset?: number) => React.ReactNode
  text: string
}) {
  const quoteStart = text.indexOf(quote)
  const before = segmentText(text.slice(0, quoteStart), glossary)
  const middle = segmentText(quote, glossary)
  const after = segmentText(text.slice(quoteStart + quote.length), glossary)
  return (
    <>
      {renderSegments(before, blockIndex)}
      {renderSegments(middle, blockIndex, true, countWords(before))}
      {renderSegments(after, blockIndex, false, countWords(before) + countWords(middle))}
    </>
  )
}

/**
 * 単語のカードを表示する。押した語と見出し語・品詞、意味と注記（辞書に無ければその案内）、意味の出どころを出し、× を押すと onClose を呼ぶ
 */
export function WordCard({ content, onClose }: { content: WordCardContent, onClose: () => void }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardSurface}>{content.surface}</Text>
          {content.source !== "not_found" && (
            <Text style={styles.cardMeta}>
              {content.lemma && content.lemma !== content.surface.toLowerCase() ? `${content.lemma}  ` : ""}
              {content.partOfSpeech ?? ""}
            </Text>
          )}
        </View>
        <Pressable accessibilityLabel="閉じる" hitSlop={12} onPress={onClose}>
          <Text style={styles.cardClose}>×</Text>
        </Pressable>
      </View>
      {content.source === "not_found" ? (
        <Text style={styles.cardNote}>辞書に見つかりませんでした。</Text>
      ) : (
        <>
          <Text style={styles.cardMeaning}>{content.meaningJa}</Text>
          {content.noteJa && <Text style={styles.cardNote}>{content.noteJa}</Text>}
        </>
      )}
      <View style={styles.cardSource}>
        <View style={[styles.cardDot, { backgroundColor: content.source === "glossary" ? MOCK_COLORS.amber : MOCK_COLORS.fgFaint }]} />
        <Text style={{ color: content.source === "glossary" ? MOCK_COLORS.amber : MOCK_COLORS.fgFaint, fontSize: 11 }}>
          {content.source === "glossary" ? "この文での意味" : "英和辞書（一般的な意味）"}
        </Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  blockBody: {
    flex: 1,
    minWidth: 0,
  },
  blockRow: {
    flexDirection: "row",
    marginBottom: 14,
  },
  card: {
    backgroundColor: MOCK_COLORS.raised,
    borderColor: MOCK_COLORS.lineStrong,
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { height: 12, width: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
  },
  cardClose: {
    color: MOCK_COLORS.fgFaint,
    fontSize: 22,
    lineHeight: 22,
  },
  cardDot: {
    borderRadius: 3,
    height: 6,
    width: 6,
  },
  cardHeader: {
    flexDirection: "row",
    gap: 12,
  },
  cardMeaning: {
    color: MOCK_COLORS.fg,
    fontSize: 15,
    lineHeight: 23,
    marginTop: 10,
  },
  cardMeta: {
    color: MOCK_COLORS.fgMuted,
    fontSize: 12,
    marginTop: 2,
  },
  cardNote: {
    color: MOCK_COLORS.fgMuted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
  },
  cardSource: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
    marginTop: 12,
  },
  cardSurface: {
    color: MOCK_COLORS.fg,
    fontFamily: MOCK_FONTS.readingSemiBold,
    fontSize: 20,
  },
  code: {
    color: MOCK_COLORS.fg,
    fontFamily: MOCK_FONTS.code,
    fontSize: 12.5,
    lineHeight: 21,
  },
  codeBlock: {
    backgroundColor: MOCK_COLORS.surface,
    borderColor: MOCK_COLORS.line,
    borderRadius: 8,
    borderWidth: 1,
    padding: 12,
  },
  gutter: {
    alignItems: "flex-end",
    gap: 6,
    paddingRight: 10,
    width: 40,
  },
  gutterText: {
    color: MOCK_COLORS.fgFaint,
    fontFamily: MOCK_FONTS.code,
    fontSize: 11,
  },
  heading: {
    color: MOCK_COLORS.fg,
    fontFamily: MOCK_FONTS.readingSemiBold,
  },
  highlight: {
    backgroundColor: "rgba(243, 178, 76, 0.22)",
  },
  inlineCode: {
    backgroundColor: MOCK_COLORS.surface,
    color: MOCK_COLORS.fg,
    fontFamily: MOCK_FONTS.code,
  },
  paragraph: {
    color: MOCK_COLORS.fg,
    fontFamily: MOCK_FONTS.reading,
  },
  peek: {
    backgroundColor: MOCK_COLORS.canvas,
    left: 0,
    minHeight: "100%",
    position: "absolute",
    right: 0,
    top: 0,
    zIndex: 2,
  },
  playBlockButton: {
    alignItems: "center",
    borderColor: MOCK_COLORS.lineStrong,
    borderRadius: 4,
    borderWidth: 1,
    height: 20,
    justifyContent: "center",
    opacity: 0.7,
    width: 20,
  },
  readingWord: {
    backgroundColor: "rgba(243, 178, 76, 0.15)",
    textDecorationColor: MOCK_COLORS.amber,
    textDecorationLine: "underline",
  },
  translateButton: {
    borderColor: MOCK_COLORS.lineStrong,
    borderRadius: 4,
    borderWidth: 1,
    opacity: 0.7,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  translateButtonActive: {
    backgroundColor: MOCK_COLORS.amberWash,
    borderColor: "rgba(243, 178, 76, 0.5)",
    opacity: 1,
  },
  translateButtonText: {
    color: MOCK_COLORS.fgMuted,
    fontSize: 11,
  },
  translation: {
    borderColor: "rgba(243, 178, 76, 0.5)",
    borderLeftWidth: 2,
    color: MOCK_COLORS.fg,
    paddingLeft: 12,
  },
})
