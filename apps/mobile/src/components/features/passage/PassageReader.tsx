import { Ionicons } from "@expo/vector-icons"
import { Fragment, memo, useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  FlatList,
  type LayoutChangeEvent,
  type ListRenderItem,
  Platform,
  Pressable,
  ScrollView,
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native"

import type { AttemptBlock, AttemptGlossaryEntry, PassageSegmentResponse } from "@repo/api-schema"

import { MIN_TOUCH_SIZE, THEME_COLORS, THEME_FONTS } from "@/const/design-theme"
import type { WordLookupRecord } from "@/features/attempt/attempt-progress"
import type { LookupDictionary } from "@/features/dictionary/use-dictionary-lookup"

import { splitInlineCode } from "./passage-text"
import type { WordCardContent } from "./WordCard"

/**
 * 根拠のハイライト。blockIndex のブロックで、セグメントの添字が [segmentStart, segmentEnd) の範囲
 */
export type ReaderHighlight = {
  blockIndex: number
  segmentEnd: number
  segmentStart: number
}

/**
 * 形は web の PassageReader と同じ（onPlayBlock に null を渡せることだけが違う）
 */
export type ReaderReadAloud = {
  /**
   * 読み上げ中（一時停止中を含む）のブロック。待機中は null
   */
  activeBlockIndex: number | null
  /**
   * false のとき段落の再生ボタンを無効にする（準備中・失敗・取得中）
   */
  isAvailable: boolean
  /**
   * 段落だけを再生している最中のブロック（その段落の再生ボタンを一時停止のアイコンにする）
   */
  playingBlockIndex: number | null
  /**
   * 読み上げ中の単語のハイライト。blockIndex のブロックで、セグメントの添字が [segmentStart, segmentEnd) の範囲
   */
  reading: { blockIndex: number, segmentEnd: number, segmentStart: number } | null
  /**
   * 親が useCallback で参照を固定する（memo した行に渡すため）。null なら段落の再生ボタンを出さない
   */
  onPlayBlock: ((blockIndex: number) => void) | null
}

type PassageReaderProps = {
  blocks: AttemptBlock[]
  /**
   * 本文の FlatList の余白（画面ごとに上下の区画が違うため）
   */
  contentContainerStyle?: StyleProp<ViewStyle>
  fontSize?: number
  glossary: AttemptGlossaryEntry[]
  highlight?: ReaderHighlight | null
  ListFooterComponent?: React.ReactElement
  ListHeaderComponent?: React.ReactElement
  peekBlock?: number | null
  /**
   * 渡すと段落の再生ボタンと読み上げ中の単語の印を出す
   */
  readAloud?: ReaderReadAloud | null
  /**
   * React 19 なので forwardRef を使わず props で受ける（結果画面の scrollToIndex と読み上げの自動スクロールに使う。viewOffset は BLOCK_SCROLL_VIEW_OFFSET）
   */
  ref?: React.Ref<FlatList<AttemptBlock>>
  /**
   * 縦の ScrollView の中に置くとき（ログイン画面のデモ）は false にする。入れ子の VirtualizedList の警告を出さないため
   */
  scrollEnabled?: boolean
  showAllTranslations?: boolean
  translatedBlocks: Set<number>
  onLookupDictionary: LookupDictionary
  /**
   * 意味が見つかったときだけ呼ぶ（解答画面が調べた単語として記録する）
   */
  onLookupWord?: (lookup: WordLookupRecord) => void
  onPeekEnd?: () => void
  onPeekStart?: (blockIndex: number) => void
  /**
   * 本文を指で動かし始めたとき（読み上げの自動スクロールを止める）。FlatList にそのまま渡す
   */
  onScrollBeginDrag?: () => void
  onToggleTranslation?: (blockIndex: number) => void
  /**
   * 単語のカードを出す・中身を差し替える。辞書は結果を待つ間 loading で 1 回、届いたら同じ requestId でもう 1 回呼ぶ
   */
  onWordCard: (content: WordCardContent) => void
}

type BlockRowProps = {
  block: AttemptBlock
  blockIndex: number
  fontSize: number
  /**
   * このブロックの根拠の範囲。根拠が別のブロックなら null
   */
  highlightEnd: number | null
  highlightStart: number | null
  isPeeking: boolean
  /**
   * この段落だけを再生している最中
   */
  isPlayingBlock: boolean
  isReadAloudAvailable: boolean
  /**
   * 読み上げ中（一時停止中を含む）のブロック
   */
  isReadingBlock: boolean
  isTranslated: boolean
  /**
   * このブロックの読み上げ中の単語の範囲。読み上げ中の単語が別のブロックなら null
   */
  readingSegmentEnd: number | null
  readingSegmentStart: number | null
  onPeekEnd?: () => void
  onPeekStart?: (blockIndex: number) => void
  onPlayBlock?: (blockIndex: number) => void
  onPressWord: (segment: PassageSegmentResponse) => void
  onToggleTranslation?: (blockIndex: number) => void
}

type SegmentTextProps = {
  blockIndex: number
  fontSize: number
  isHighlighted: boolean
  /**
   * 読み上げ中の単語（根拠のハイライトと重なってもよい）
   */
  isReading: boolean
  segment: PassageSegmentResponse
  onPeekEnd?: () => void
  onPeekStart?: (blockIndex: number) => void
  onPressWord: (segment: PassageSegmentResponse) => void
}

const DEFAULT_FONT_SIZE = 17

/**
 * 左の欄（段落番号・「訳」・段落の再生ボタン）の幅。「訳」と再生ボタンの押せる範囲を左の欄の中に収める
 * （右の本文にはみ出すと行の先頭の単語が押せなくなり、左にはみ出すと本文の一覧の左に余白が無い画面で切れるため）
 */
export const PASSAGE_GUTTER_WIDTH = MIN_TOUCH_SIZE

/**
 * 左の欄の右の余白（本文との間）
 */
const GUTTER_PADDING_RIGHT = 14

const GUTTER_GAP = 6

/**
 * 左の欄の「訳」と段落の再生ボタンの見た目の大きさ（四方）
 */
const GUTTER_BUTTON_SIZE = 20

/**
 * 左の欄の左端から「訳」と段落の再生ボタンの見た目までの幅
 */
const GUTTER_BUTTON_LEFT = PASSAGE_GUTTER_WIDTH - GUTTER_PADDING_RIGHT - GUTTER_BUTTON_SIZE

/**
 * scrollToIndex でブロックを出すときの上の余白（ブロックを画面の上端に貼り付けない）。
 * まだ描画していないブロックへの scrollToIndex をやり直すときもこの値を使うので、呼び出し側も同じ値を渡す
 */
export const BLOCK_SCROLL_VIEW_OFFSET = 80

/**
 * まだ描画していないブロックへの scrollToIndex をやり直すまでの時間（見積もった位置までスクロールして描画させる間）
 */
const SCROLL_TO_INDEX_RETRY_DELAY_MS = 100

/**
 * scrollToIndex をやり直す回数の上限（描画が追いつかなくても繰り返し続けないため）
 */
const MAX_SCROLL_TO_INDEX_RETRIES = 3

/**
 * 段落の長押しが成立するまでの時間。単語の <Text> の長押しは RN の既定（500ms）で、Text では変えられない
 */
const LONG_PRESS_DELAY_MS = 300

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
    const color = match[1] ? THEME_COLORS.codeComment : match[2] ? THEME_COLORS.codeString : match[3] ? THEME_COLORS.codeKeyword : THEME_COLORS.codeFn
    nodes.push(<Text key={index} style={{ color }}>{match[0]}</Text>)
    plainTextStart = index + match[0].length
  }
  nodes.push(code.slice(plainTextStart))
  return <Text style={styles.code}>{nodes}</Text>
}

/**
 * 段落の和訳を、本文より少し小さい文字で表示する。インラインコードはコードの見た目にし、isHeading のときは見出しの見た目にする
 */
function TranslationText({ fontSize, isHeading, text }: { fontSize: number, isHeading: boolean, text: string }) {
  return (
    <Text style={[styles.translation, isHeading && styles.translationHeading, { fontSize: fontSize * 0.92, lineHeight: Math.round(fontSize * 1.8) }]}>
      {splitInlineCode(text).map((part, index) =>
        part.isCode
          ? <Text key={index} style={[styles.inlineCode, { fontSize: fontSize * 0.78 }]}>{part.text}</Text>
          : <Fragment key={index}>{part.text}</Fragment>)}
    </Text>
  )
}

/**
 * 本文の 1 セグメントを表示する。押せる単語（can_look_up が false でない単語）を押すと onPressWord を呼び、単語の上の長押しは押せない単語でも段落の和訳にする。
 * 根拠の範囲はハイライトし、読み上げ中の印は単語とインラインコードに付ける（web と同じ）
 */
function SegmentText({ blockIndex, fontSize, isHighlighted, isReading, segment, onPeekEnd, onPeekStart, onPressWord }: SegmentTextProps) {
  if (segment.kind === "code") {
    return (
      <Text style={[styles.inlineCode, { fontSize: fontSize * 0.82 }, isHighlighted && styles.highlight, isReading && styles.readingWord]}>
        {segment.text}
      </Text>
    )
  }
  if (segment.kind !== "word") {
    return isHighlighted ? <Text style={styles.highlight}>{segment.text}</Text> : segment.text
  }
  /**
   * can_look_up が無い（古い api）ときも押せる単語にする
   */
  const canLookUp = segment.can_look_up !== false
  /**
   * RN の Text は選択範囲を取得できないので、単語ごとの入れ子の <Text onPress> で押させる。
   * RN の Responder は長押しが成立すると onPress を呼ばないので、長押しではカードは出ない
   */
  return (
    <Text
      style={[isHighlighted && styles.highlight, isReading && styles.readingWord]}
      onLongPress={onPeekStart ? () => onPeekStart(blockIndex) : undefined}
      onPress={canLookUp ? () => onPressWord(segment) : undefined}
      onPressOut={onPeekEnd}
    >
      {segment.text}
    </Text>
  )
}

const MemoizedSegmentText = memo(SegmentText)

/**
 * 本文の 1 ブロック（段落・見出し・コード）を、左の欄（段落番号・訳のボタン・段落の再生ボタン）と本文に分けて表示する。
 * 訳のボタンで英文と和訳を切り替え（onToggleTranslation）、再生ボタンでその段落を読み上げ（onPlayBlock）、本文を長押ししている間は和訳を重ねる。
 * 読み上げ中のブロックは、左の欄の段落番号（見出しは #）を amber にする
 */
function BlockRow({
  block,
  blockIndex,
  fontSize,
  highlightEnd,
  highlightStart,
  isPeeking,
  isPlayingBlock,
  isReadAloudAvailable,
  isReadingBlock,
  isTranslated,
  readingSegmentEnd,
  readingSegmentStart,
  onPeekEnd,
  onPeekStart,
  onPlayBlock,
  onPressWord,
  onToggleTranslation,
}: BlockRowProps) {
  /**
   * 長押しの和訳の高さ。英文より高いときは本文の高さをそこまで広げる（次の行に重ならないように）
   */
  const [peekHeight, setPeekHeight] = useState(0)
  const isCode = block.type === "code"
  const isHeading = block.type === "heading"
  const translation = isCode ? null : block.translation_ja
  const hasTranslationToggle = translation !== null && onToggleTranslation !== undefined
  const isPeekVisible = isPeeking && !isTranslated && translation !== null

  /**
   * 重ねた和訳の高さを peekHeight に覚える
   */
  const measurePeek = useCallback((event: LayoutChangeEvent) => setPeekHeight(event.nativeEvent.layout.height), [])

  return (
    <View style={styles.blockRow}>
      <View style={[styles.gutter, isHeading ? styles.gutterHeading : null]}>
        {isHeading && <Text style={[styles.gutterText, isReadingBlock && styles.gutterTextReading]}>#</Text>}
        {block.paragraph_number !== null && <Text style={[styles.gutterText, isReadingBlock && styles.gutterTextReading]}>{block.paragraph_number}</Text>}
        {hasTranslationToggle && (
          <Pressable
            accessibilityLabel={isTranslated ? "英文に戻す" : "この段落を和訳で表示"}
            accessibilityRole="button"
            accessibilityState={{ selected: isTranslated }}
            style={styles.gutterTouchArea}
            onPress={() => onToggleTranslation(blockIndex)}
          >
            <View style={[styles.translateButton, isTranslated && styles.translateButtonActive]}>
              <Text style={[styles.translateButtonText, isTranslated && styles.translateButtonTextActive]}>訳</Text>
            </View>
          </Pressable>
        )}
        {!isCode && onPlayBlock && (
          <Pressable
            accessibilityLabel={isPlayingBlock ? "この段落の読み上げを一時停止" : "この段落を読み上げ"}
            accessibilityRole="button"
            accessibilityState={{ disabled: !isReadAloudAvailable, selected: isPlayingBlock }}
            disabled={!isReadAloudAvailable}
            style={[styles.gutterTouchArea, hasTranslationToggle && styles.playBlockTouchAreaAfterTranslate]}
            onPress={() => onPlayBlock(blockIndex)}
          >
            <View style={[styles.playBlockButton, isReadingBlock && styles.translateButtonActive, !isReadAloudAvailable && styles.playBlockButtonDisabled]}>
              <Ionicons color={isReadingBlock ? THEME_COLORS.amber : THEME_COLORS.fgMuted} name={isPlayingBlock ? "pause" : "play"} size={10} />
            </View>
          </Pressable>
        )}
      </View>

      <View style={styles.blockBody}>
        {isCode ? (
          <ScrollView horizontal style={styles.codeBlock}>
            <HighlightedCode code={block.text} />
          </ScrollView>
        ) : isTranslated && translation !== null ? (
          <TranslationText fontSize={fontSize} isHeading={isHeading} text={translation} />
        ) : (
          <Pressable
            delayLongPress={LONG_PRESS_DELAY_MS}
            disabled={!onPeekStart}
            style={isPeekVisible && peekHeight > 0 ? { minHeight: peekHeight } : undefined}
            onLongPress={() => onPeekStart?.(blockIndex)}
            onPressOut={onPeekEnd}
          >
            <Text
              style={isHeading
                ? [styles.heading, { fontSize: fontSize * 1.45, lineHeight: Math.round(fontSize * 1.8) }]
                : [styles.paragraph, { fontSize, lineHeight: Math.round(fontSize * 1.75) }]}
            >
              {block.segments.map((segment, index) => (
                <MemoizedSegmentText
                  key={index}
                  blockIndex={blockIndex}
                  fontSize={fontSize}
                  isHighlighted={highlightStart !== null && highlightEnd !== null && index >= highlightStart && index < highlightEnd}
                  isReading={readingSegmentStart !== null && readingSegmentEnd !== null && index >= readingSegmentStart && index < readingSegmentEnd}
                  segment={segment}
                  onPeekEnd={onPeekEnd}
                  onPeekStart={onPeekStart}
                  onPressWord={onPressWord}
                />
              ))}
            </Text>
            {/**
              * 長押し中の和訳は英文の要素を残したまま上に重ねる（英文を差し替えると押している要素が消えて onPressOut が来なくなるため）
              */}
            {isPeekVisible && (
              <View style={styles.peek} onLayout={measurePeek}>
                <TranslationText fontSize={fontSize} isHeading={isHeading} text={translation} />
              </View>
            )}
          </Pressable>
        )}
      </View>
    </View>
  )
}

/**
 * 行ごとの値だけを受け取り memo する（1 段落の切り替えや毎秒のタイマーで全行を描き直さないため）。
 * 読み上げもブロックごとの値だけを受け取るので、単語が変わっても描き直すのは読み上げ中の行だけになる
 */
const MemoizedBlockRow = memo(BlockRow)

/**
 * 本文の行の key を、ブロックの添字の文字列で返す
 */
const extractBlockKey = (_block: AttemptBlock, index: number): string => String(index)

/**
 * 問題の本文を、ブロックごとに FlatList の 1 行にして表示する。セグメントは api が分割したもの（blocks[].segments）をそのまま描画する（分割は api の 1 か所だけ）
 *
 * - 単語を押すと onWordCard で単語のカードを出す。用語集の語句（glossary_entry_id）は「この文での意味」、それ以外は onLookupDictionary で英和辞書を引く
 * - 長押しはブロックの本文を包む Pressable と単語の <Text> の両方で受け、押している間だけ和訳を重ねる。読み上げ中の段落でも重ねる
 */
export function PassageReader({
  blocks,
  contentContainerStyle,
  fontSize = DEFAULT_FONT_SIZE,
  glossary,
  highlight = null,
  ListFooterComponent,
  ListHeaderComponent,
  peekBlock = null,
  readAloud = null,
  ref,
  scrollEnabled = true,
  showAllTranslations = false,
  translatedBlocks,
  onLookupDictionary,
  onLookupWord,
  onPeekEnd,
  onPeekStart,
  onScrollBeginDrag,
  onToggleTranslation,
  onWordCard,
}: PassageReaderProps) {
  /**
   * 押すたびに増やす。辞書の結果が届いたときに、別の単語を押した後なら捨てる
   */
  const requestIdRef = useRef(0)
  const glossaryById = useMemo(() => new Map(glossary.map(entry => [entry.id, entry])), [glossary])

  /**
   * scrollToIndex のやり直しに使う FlatList。props の ref にも同じものを渡す
   */
  const listRef = useRef<FlatList<AttemptBlock> | null>(null)
  /**
   * 本文より上の区画（ListHeaderComponent）の高さ。まだ描画していないブロックの位置の見積もりに足す
   */
  const headerHeightRef = useRef(0)
  /**
   * 実行中の scrollToIndex のやり直しが何回目か。0 は呼び出し側からの scrollToIndex
   * （scrollToIndex は失敗すると同期で onScrollToIndexFailed を呼ぶので、その中で何回目の失敗かが分かる）
   */
  const retryAttemptRef = useRef(0)
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (retryTimerRef.current !== null) clearTimeout(retryTimerRef.current)
  }, [])

  /**
   * FlatList を listRef と props の ref の両方に入れる
   */
  const setListRef = useCallback((instance: FlatList<AttemptBlock> | null) => {
    listRef.current = instance
    if (typeof ref === "function") ref(instance)
    else if (ref) ref.current = instance
  }, [ref])

  /**
   * 本文より上の区画の高さを headerHeightRef に覚える
   */
  const measureHeader = useCallback((event: LayoutChangeEvent) => {
    headerHeightRef.current = event.nativeEvent.layout.height
  }, [])

  const header = useMemo(
    () => (ListHeaderComponent ? <View onLayout={measureHeader}>{ListHeaderComponent}</View> : undefined),
    [ListHeaderComponent, measureHeader],
  )

  /**
   * 失敗した scrollToIndex をやり直す。描画済みのブロックの平均の高さから見積もった位置まで先にスクロールして描画させ、
   * 100ms 後にもう一度 scrollToIndex する。やり直すのは MAX_SCROLL_TO_INDEX_RETRIES 回まで
   */
  const retryScrollToIndex = useCallback((info: { averageItemLength: number, index: number }) => {
    const retryAttempt = retryAttemptRef.current + 1
    if (retryAttempt > MAX_SCROLL_TO_INDEX_RETRIES) return
    /**
     * まだ描画していない遠いブロックへの scrollToIndex は失敗する（高さが行ごとに違い getItemLayout を渡せないため）ので、先に描画させる
     */
    listRef.current?.scrollToOffset({ animated: false, offset: headerHeightRef.current + info.averageItemLength * info.index })
    if (retryTimerRef.current !== null) clearTimeout(retryTimerRef.current)
    retryTimerRef.current = setTimeout(() => {
      retryTimerRef.current = null
      retryAttemptRef.current = retryAttempt
      listRef.current?.scrollToIndex({ animated: true, index: info.index, viewOffset: BLOCK_SCROLL_VIEW_OFFSET })
      retryAttemptRef.current = 0
    }, SCROLL_TO_INDEX_RETRY_DELAY_MS)
  }, [])

  /**
   * 英和辞書で surface を引き、単語のカードの意味を埋める（見つからない・失敗したときはその状態にする）。意味が見つかったときは onLookupWord で記録する。
   * 結果が届く前に別の単語を押していたら何もしない
   */
  const showDictionaryMeaning = useCallback(async (requestId: number, surface: string) => {
    /**
     * requestId が、最後に押した単語の番号のままか
     */
    const isLatestRequest = () => requestIdRef.current === requestId
    try {
      const dictionaryResult = await onLookupDictionary(surface)
      if (!isLatestRequest()) return
      if (dictionaryResult === null) {
        onWordCard({ meaning: { status: "not_found" }, requestId, surface })
        return
      }
      onWordCard({ meaning: { lemma: dictionaryResult.headword, meaningJa: dictionaryResult.meaningJa, status: "dictionary" }, requestId, surface })
      onLookupWord?.({ glossaryEntryId: null, lemma: dictionaryResult.headword, source: "dictionary", surface })
    } catch {
      if (isLatestRequest()) onWordCard({ meaning: { status: "failed" }, requestId, surface })
    }
  }, [onLookupDictionary, onLookupWord, onWordCard])

  /**
   * 押された単語のカードを出す。用語集の語句はその意味をすぐ出して onLookupWord で記録し、それ以外は読み込み中のカードを出してから英和辞書を引く
   */
  const pressWord = useCallback((segment: PassageSegmentResponse) => {
    requestIdRef.current += 1
    const requestId = requestIdRef.current
    const surface = segment.text
    const glossaryEntry = segment.glossary_entry_id === undefined ? undefined : glossaryById.get(segment.glossary_entry_id)
    if (glossaryEntry) {
      onWordCard({
        meaning: { lemma: glossaryEntry.lemma, meaningJa: glossaryEntry.meaning_ja, noteJa: glossaryEntry.note_ja, partOfSpeech: glossaryEntry.part_of_speech, status: "glossary" },
        requestId,
        surface,
      })
      onLookupWord?.({ glossaryEntryId: glossaryEntry.id, lemma: glossaryEntry.lemma, source: "glossary", surface })
      return
    }
    /**
     * 結果を待つ間もカードは出し、意味の部分だけ後から埋める
     */
    onWordCard({ meaning: { status: "loading" }, requestId, surface })
    void showDictionaryMeaning(requestId, surface)
  }, [glossaryById, onLookupWord, onWordCard, showDictionaryMeaning])

  /**
   * 読み上げの値は個別に取り出して renderItem の依存にする（親が毎回作る readAloud のオブジェクトで、毎秒のタイマーごとに作り直さないため）
   */
  const activeBlockIndex = readAloud?.activeBlockIndex ?? null
  const isReadAloudAvailable = readAloud?.isAvailable ?? false
  const playingBlockIndex = readAloud?.playingBlockIndex ?? null
  const readingBlockIndex = readAloud?.reading?.blockIndex ?? null
  const readingSegmentEnd = readAloud?.reading?.segmentEnd ?? null
  const readingSegmentStart = readAloud?.reading?.segmentStart ?? null
  const onPlayBlock = readAloud?.onPlayBlock ?? undefined

  /**
   * 本文の 1 ブロックの行を描く。根拠・読み上げ・長押し・和訳の表示を、そのブロックの値に絞って渡す
   */
  const renderItem = useCallback<ListRenderItem<AttemptBlock>>(({ index, item }) => {
    const isHighlightBlock = highlight?.blockIndex === index
    const isReadingBlock = activeBlockIndex === index
    const isReadingWordBlock = readingBlockIndex === index
    return (
      <MemoizedBlockRow
        block={item}
        blockIndex={index}
        fontSize={fontSize}
        highlightEnd={isHighlightBlock ? highlight.segmentEnd : null}
        highlightStart={isHighlightBlock ? highlight.segmentStart : null}
        isPeeking={peekBlock === index}
        isPlayingBlock={playingBlockIndex === index}
        isReadAloudAvailable={isReadAloudAvailable}
        isReadingBlock={isReadingBlock}
        /**
         * 読み上げ中の段落は、和訳を表示していても英文で出す（音声とハイライトを英文に合わせる。translatedBlocks 自体は変えない）
         */
        isTranslated={!isReadingBlock && item.type !== "code" && item.translation_ja !== null && (showAllTranslations || translatedBlocks.has(index))}
        readingSegmentEnd={isReadingWordBlock ? readingSegmentEnd : null}
        readingSegmentStart={isReadingWordBlock ? readingSegmentStart : null}
        onPeekEnd={onPeekEnd}
        onPeekStart={onPeekStart}
        onPlayBlock={onPlayBlock}
        onPressWord={pressWord}
        onToggleTranslation={onToggleTranslation}
      />
    )
  }, [
    activeBlockIndex,
    fontSize,
    highlight,
    isReadAloudAvailable,
    onPeekEnd,
    onPeekStart,
    onPlayBlock,
    onToggleTranslation,
    peekBlock,
    playingBlockIndex,
    pressWord,
    readingBlockIndex,
    readingSegmentEnd,
    readingSegmentStart,
    showAllTranslations,
    translatedBlocks,
  ])

  /**
   * 画面外のブロックは描画しない（600 語で入れ子の <Text> が 1,500 程度になるため）
   */
  return (
    <FlatList
      ref={setListRef}
      ListFooterComponent={ListFooterComponent}
      ListHeaderComponent={header}
      contentContainerStyle={contentContainerStyle}
      data={blocks}
      initialNumToRender={6}
      keyExtractor={extractBlockKey}
      maxToRenderPerBatch={4}
      removeClippedSubviews={Platform.OS === "android"}
      renderItem={renderItem}
      scrollEnabled={scrollEnabled}
      windowSize={7}
      onScrollBeginDrag={onScrollBeginDrag}
      onScrollToIndexFailed={retryScrollToIndex}
    />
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
  code: {
    color: THEME_COLORS.fg,
    fontFamily: THEME_FONTS.code,
    fontSize: 12.5,
    lineHeight: 21,
  },
  codeBlock: {
    backgroundColor: THEME_COLORS.surface,
    borderColor: THEME_COLORS.line,
    borderRadius: 8,
    borderWidth: 1,
    padding: 12,
  },
  gutter: {
    alignItems: "flex-end",
    gap: GUTTER_GAP,
    paddingRight: GUTTER_PADDING_RIGHT,
    paddingTop: 6,
    width: PASSAGE_GUTTER_WIDTH,
  },
  gutterHeading: {
    paddingTop: 8,
  },
  /**
   * 並びの中では GUTTER_BUTTON_SIZE 四方を占め、押せる範囲は左の欄の幅いっぱいに広げ、上下のはみ出した分は重ねる
   */
  gutterTouchArea: {
    alignItems: "flex-start",
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
    marginLeft: -GUTTER_BUTTON_LEFT,
    marginRight: -(MIN_TOUCH_SIZE - GUTTER_BUTTON_SIZE - GUTTER_BUTTON_LEFT),
    marginVertical: -(MIN_TOUCH_SIZE - GUTTER_BUTTON_SIZE) / 2,
    paddingLeft: GUTTER_BUTTON_LEFT,
    width: MIN_TOUCH_SIZE,
  },
  gutterText: {
    color: THEME_COLORS.fgFaint,
    fontFamily: THEME_FONTS.code,
    fontSize: 11,
  },
  gutterTextReading: {
    color: THEME_COLORS.amber,
  },
  heading: {
    color: THEME_COLORS.fg,
    fontFamily: THEME_FONTS.readingSemiBold,
  },
  highlight: {
    backgroundColor: "rgba(243, 178, 76, 0.22)",
  },
  inlineCode: {
    backgroundColor: THEME_COLORS.surface,
    color: THEME_COLORS.fg,
    fontFamily: THEME_FONTS.code,
  },
  paragraph: {
    color: THEME_COLORS.fg,
    fontFamily: THEME_FONTS.reading,
  },
  peek: {
    backgroundColor: THEME_COLORS.canvas,
    left: 0,
    minHeight: "100%",
    pointerEvents: "none",
    position: "absolute",
    right: 0,
    top: 0,
    zIndex: 2,
  },
  playBlockButton: {
    alignItems: "center",
    borderColor: THEME_COLORS.lineStrong,
    borderRadius: 4,
    borderWidth: 1,
    height: GUTTER_BUTTON_SIZE,
    justifyContent: "center",
    opacity: 0.7,
    width: GUTTER_BUTTON_SIZE,
  },
  playBlockButtonDisabled: {
    opacity: 0.3,
  },
  /**
   * 「訳」の押せる範囲と重ならないよう、「訳」との間を押せる範囲のはみ出した分だけ広げる
   */
  playBlockTouchAreaAfterTranslate: {
    marginTop: (MIN_TOUCH_SIZE - GUTTER_BUTTON_SIZE) / 2 - GUTTER_GAP,
  },
  /**
   * 読み上げ中の単語：琥珀の淡い背景と下線（単語のカードを開いた単語の表示とは別の見た目）
   */
  readingWord: {
    backgroundColor: "rgba(243, 178, 76, 0.15)",
    textDecorationColor: THEME_COLORS.amber,
    textDecorationLine: "underline",
  },
  translateButton: {
    alignItems: "center",
    borderColor: THEME_COLORS.lineStrong,
    borderRadius: 4,
    borderWidth: 1,
    height: GUTTER_BUTTON_SIZE,
    justifyContent: "center",
    opacity: 0.7,
    width: GUTTER_BUTTON_SIZE,
  },
  translateButtonActive: {
    backgroundColor: THEME_COLORS.amberWash,
    borderColor: "rgba(243, 178, 76, 0.5)",
    opacity: 1,
  },
  translateButtonText: {
    color: THEME_COLORS.fgMuted,
    fontSize: 11,
  },
  translateButtonTextActive: {
    color: THEME_COLORS.amber,
  },
  translation: {
    borderColor: "rgba(243, 178, 76, 0.5)",
    borderLeftWidth: 2,
    color: THEME_COLORS.fg,
    paddingLeft: 12,
  },
  translationHeading: {
    fontWeight: "600",
  },
})
