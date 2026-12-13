import { useId } from "react"
import { Pressable, ScrollView, type StyleProp, StyleSheet, Text, View, type ViewStyle } from "react-native"
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg"

import type { GetVocabularySessionResponse } from "@repo/api-schema"

import { splitDictionarySenses } from "@/components/features/passage/passage-text"
import { MIN_TOUCH_SIZE, THEME_COLORS, THEME_FONTS } from "@/const/design-theme"
import { describeCardSource, describeMeaningSource, isMeaningShortened } from "@/features/vocabulary/vocabulary-session"

import { PRESSED_BACKGROUND, type PronunciationControls, SentenceSoundButton, WordSoundButton } from "./PronunciationButtons"
import { PAPER_MAX_FONT_SCALE, SentenceText } from "./SentenceText"

export type VocabularyCard = GetVocabularySessionResponse["cards"][number]

/**
 * 「全部の意味」のボタンの高さ
 */
const ALL_MEANINGS_BUTTON_HEIGHT = 26

/**
 * 束の後ろの 2 枚。手前のカードと合わせて 3 枚に見えるよう、1 枚ごとに下へずらし、横にも少しずらして傾ける（web と同じ）
 */
const STACK_LAYERS: { color: string, transform: ViewStyle["transform"] }[] = [
  { color: "#e1d4ba", transform: [{ translateX: -7 }, { translateY: 22 }, { rotate: "-2.2deg" }] },
  { color: "#ebdfc7", transform: [{ translateX: 5 }, { translateY: 11 }, { rotate: "1.4deg" }] },
]

/**
 * 紙に、単語帳のリングを通す穴を表示する（パンチで開けた穴から、後ろの暗い画面が見える）
 */
function PunchHole() {
  return (
    <View pointerEvents="none" style={styles.hole}>
      <View style={styles.holeInner} />
    </View>
  )
}

/**
 * カードの紙の 1 枚（表と裏で共通の地）を表示し、リングの穴を開けて children を載せる。
 * 読書灯が上から当たっているように上ほど明るくし、tone で表と裏の紙の色を変える
 */
export function PaperSheet({ children, style, tone = "front" }: { children: React.ReactNode, style?: StyleProp<ViewStyle>, tone?: "back" | "front" }) {
  /**
   * グラデーションの id は 1 枚ごとに変える（web 表示では同じ DOM に複数の紙が並ぶため）
   */
  const gradientId = `paper-${tone}-${useId().replace(/[^\w-]/g, "")}`
  return (
    <View style={[styles.sheet, style]}>
      {/**
        * 影は外側、角の切り取りは内側の View に分ける（同じ View に overflow: hidden と影を付けると、iOS では影も切られる）
        */}
      <View style={styles.sheetClip}>
        <Svg height="100%" pointerEvents="none" style={StyleSheet.absoluteFill} width="100%">
          <Defs>
            <LinearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <Stop offset="0" stopColor={tone === "front" ? "#f7eedc" : "#f1e6d0"} />
              <Stop offset="0.45" stopColor={tone === "front" ? THEME_COLORS.paper : "#ede1ca"} />
              <Stop offset="1" stopColor={THEME_COLORS.paperDeep} />
            </LinearGradient>
          </Defs>
          <Rect fill={`url(#${gradientId})`} height="100%" width="100%" />
        </Svg>
        <PunchHole />
        {children}
      </View>
    </View>
  )
}

/**
 * カードの語句と、見出し語（語句と違うとき）・品詞を表示する。pronunciation を渡すと語句の右に発音のボタンを置く。
 * size が lg なら語句を大きく中央に、sm なら小さく横に並べて出す
 */
function WordHeading({ card, pronunciation, size }: { card: VocabularyCard, pronunciation?: PronunciationControls, size: "lg" | "sm" }) {
  const isLemmaVisible = card.lemma !== card.surface.toLowerCase()
  const wordButton = pronunciation && (
    <WordSoundButton controls={pronunciation} isReady={card.pronunciation.word_url !== null} lemma={card.lemma} size={size} />
  )
  return (
    <View style={size === "lg" ? styles.headingLarge : [styles.headingSmall, pronunciation && styles.headingSmallWithSound]}>
      {size === "lg" ? (
        <View style={styles.surfaceRow}>
          {/**
            * 左にボタンと同じ幅の空きを置いて語句を中央に保つ（長い語句はボタンの左で折り返す）
            */}
          {pronunciation && <View style={styles.surfaceSpacer} />}
          <Text maxFontSizeMultiplier={PAPER_MAX_FONT_SCALE} style={styles.surfaceLarge}>{card.surface}</Text>
          {wordButton}
        </View>
      ) : (
        <>
          <Text maxFontSizeMultiplier={PAPER_MAX_FONT_SCALE} style={styles.surfaceSmall}>{card.surface}</Text>
          {wordButton}
        </>
      )}
      {(isLemmaVisible || card.part_of_speech) && (
        <View style={styles.headingMeta}>
          {isLemmaVisible && <Text maxFontSizeMultiplier={PAPER_MAX_FONT_SCALE} style={styles.lemma}>{card.lemma}</Text>}
          {card.part_of_speech && <Text maxFontSizeMultiplier={PAPER_MAX_FONT_SCALE} style={styles.partOfSpeech}>{card.part_of_speech}</Text>}
        </View>
      )}
    </View>
  )
}

/**
 * カードの表を表示する。新しい単語なら「新しい単語」の印、語句と発音のボタン、単語を含む 1 文とその発音のボタン、出どころ（問題のタイトルか例文の出典）を出す
 */
export function PaperCardFront({ card, pronunciation }: { card: VocabularyCard, pronunciation?: PronunciationControls }) {
  const source = describeCardSource(card)
  return (
    <View style={styles.face}>
      {card.stage === null && <Text maxFontSizeMultiplier={PAPER_MAX_FONT_SCALE} style={styles.newStamp}>新しい単語</Text>}
      <View style={styles.frontBody}>
        <WordHeading card={card} pronunciation={pronunciation} size="lg" />
        {card.sentence && (
          <View style={styles.frontSentenceBlock}>
            <SentenceText isPlaying={pronunciation?.playing === "sentence"} sentence={card.sentence} style={styles.frontSentence} />
            {pronunciation && card.pronunciation.sentence && <SentenceSoundButton align="center" controls={pronunciation} />}
          </View>
        )}
      </View>
      {source && <Text maxFontSizeMultiplier={PAPER_MAX_FONT_SCALE} numberOfLines={1} style={styles.source}>— {source}</Text>}
    </View>
  )
}

/**
 * カードの裏を表示する。語句、単語を含む 1 文（2 行まで）とその発音のボタン、短い意味と注記、意味の出どころを出す。
 * 英和辞書の意味を短くした単語は、「全部の意味」で辞書の全部の語義（紙の中でスクロールする）に切り替えられる
 */
export function PaperCardBack({
  card,
  isAllMeaningsShown,
  pronunciation,
  onToggleAllMeanings,
}: {
  card: VocabularyCard
  isAllMeaningsShown: boolean
  pronunciation?: PronunciationControls
  onToggleAllMeanings: () => void
}) {
  const isShortened = isMeaningShortened(card)
  return (
    <View style={styles.face}>
      <WordHeading card={card} pronunciation={pronunciation} size="sm" />
      {card.sentence && (
        <SentenceText isPlaying={pronunciation?.playing === "sentence"} numberOfLines={2} sentence={card.sentence} style={styles.backSentence} />
      )}
      {pronunciation && card.sentence && card.pronunciation.sentence && (
        <View style={styles.backSentenceSound}><SentenceSoundButton align="start" controls={pronunciation} /></View>
      )}
      <View style={styles.fold} />
      {isShortened && isAllMeaningsShown ? (
        <ScrollView nestedScrollEnabled contentContainerStyle={styles.senses} style={styles.meanings}>
          {splitDictionarySenses(card.meaning_ja).map((sense, index) => (
            <Text key={index} maxFontSizeMultiplier={PAPER_MAX_FONT_SCALE} style={styles.sense}>{`${index + 1}. ${sense}`}</Text>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.meanings}>
          <Text maxFontSizeMultiplier={PAPER_MAX_FONT_SCALE} numberOfLines={3} style={styles.meaning}>{card.short_meaning_ja}</Text>
          {card.note_ja && <Text maxFontSizeMultiplier={PAPER_MAX_FONT_SCALE} numberOfLines={3} style={styles.note}>{card.note_ja}</Text>}
        </View>
      )}
      <View style={styles.origin}>
        <View style={styles.originLabel}>
          <View style={[styles.originDot, { backgroundColor: card.meaning_source === "dictionary" ? THEME_COLORS.inkFaint : THEME_COLORS.amber }]} />
          <Text maxFontSizeMultiplier={PAPER_MAX_FONT_SCALE} style={styles.originText}>{describeMeaningSource(card.meaning_source)}</Text>
        </View>
        {isShortened && (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: isAllMeaningsShown }}
            style={styles.allMeaningsTouchArea}
            onPress={onToggleAllMeanings}
          >
            {({ pressed }) => (
              <View style={[styles.allMeaningsButton, pressed && styles.allMeaningsButtonPressed]}>
                <Text maxFontSizeMultiplier={PAPER_MAX_FONT_SCALE} style={styles.allMeaningsLabel}>{isAllMeaningsShown ? "短い意味に戻す" : "全部の意味"}</Text>
                <Svg fill="none" height={12} style={isAllMeaningsShown && styles.chevronUp} viewBox="0 0 24 24" width={12}>
                  <Path d="M6 9l6 6 6-6" stroke={THEME_COLORS.inkMuted} strokeWidth={2.5} />
                </Svg>
              </View>
            )}
          </Pressable>
        )}
      </View>
    </View>
  )
}

/**
 * 手前のカードの後ろに、束の紙を最大 2 枚重ねて表示する。残りの枚数に合わせて出す枚数を減らす（残り 1 枚なら 1 枚、0 枚なら出さない）
 */
export function CardStackBehind({ count }: { count: number }) {
  const layers = STACK_LAYERS.slice(STACK_LAYERS.length - Math.min(Math.max(count, 0), STACK_LAYERS.length))
  return (
    <>
      {layers.map(layer => (
        <View key={layer.color} pointerEvents="none" style={[styles.stackLayer, { backgroundColor: layer.color, transform: layer.transform }]} />
      ))}
    </>
  )
}

const styles = StyleSheet.create({
  allMeaningsButton: {
    alignItems: "center",
    borderRadius: 999,
    flexDirection: "row",
    gap: 4,
    height: ALL_MEANINGS_BUTTON_HEIGHT,
    paddingHorizontal: 10,
  },
  allMeaningsButtonPressed: {
    backgroundColor: PRESSED_BACKGROUND,
  },
  allMeaningsLabel: {
    color: THEME_COLORS.inkMuted,
    fontSize: 12,
  },
  /**
   * 並びの中ではボタンの見た目の高さを占め、押せる範囲のはみ出した分は上下に重ねる。
   * 右は余白の分だけ右へずらし、文字の右端を紙の余白にそろえる
   */
  allMeaningsTouchArea: {
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
    marginRight: -10,
    marginVertical: -(MIN_TOUCH_SIZE - ALL_MEANINGS_BUTTON_HEIGHT) / 2,
  },
  backSentence: {
    color: THEME_COLORS.inkFaint,
    fontSize: 12.5,
    marginTop: 6,
    textAlign: "left",
  },
  backSentenceSound: {
    marginTop: 4,
  },
  chevronUp: {
    transform: [{ rotate: "180deg" }],
  },
  face: {
    flex: 1,
    paddingBottom: 18,
    paddingHorizontal: 24,
    paddingTop: 48,
  },
  fold: {
    borderColor: "rgba(153, 140, 118, 0.5)",
    borderStyle: "dashed",
    borderTopWidth: 1,
    marginVertical: 14,
  },
  frontBody: {
    flex: 1,
    gap: 22,
    justifyContent: "center",
  },
  frontSentence: {
    color: THEME_COLORS.inkMuted,
    fontSize: 15,
    textAlign: "center",
  },
  frontSentenceBlock: {
    gap: 8,
  },
  headingLarge: {
    alignItems: "center",
  },
  headingMeta: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  headingSmall: {
    alignItems: "baseline",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  /**
   * 発音のボタンと並べるときは縦の中央でそろえ、語句とボタンの間を詰める。
   * 見出しを下の 1 文より前に出し、発音のボタンの押せる範囲が 1 文に重なる所も押せるようにする
   */
  headingSmallWithSound: {
    alignItems: "center",
    columnGap: 4,
    zIndex: 1,
  },
  hole: {
    alignItems: "center",
    backgroundColor: THEME_COLORS.paperDeep,
    borderRadius: 12,
    height: 24,
    justifyContent: "center",
    left: 16,
    position: "absolute",
    top: 16,
    width: 24,
    zIndex: 1,
  },
  holeInner: {
    backgroundColor: THEME_COLORS.canvas,
    borderRadius: 7,
    height: 14,
    width: 14,
  },
  lemma: {
    color: THEME_COLORS.inkMuted,
    fontFamily: THEME_FONTS.reading,
    fontSize: 13,
  },
  meaning: {
    color: THEME_COLORS.ink,
    fontSize: 19,
    fontWeight: "700",
    lineHeight: 26,
  },
  meanings: {
    flex: 1,
  },
  newStamp: {
    borderColor: "rgba(148, 96, 15, 0.5)",
    borderRadius: 4,
    borderWidth: 1,
    color: THEME_COLORS.inkAmber,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    position: "absolute",
    right: 16,
    top: 16,
    transform: [{ rotate: "2deg" }],
  },
  note: {
    borderColor: "rgba(148, 96, 15, 0.4)",
    borderLeftWidth: 2,
    color: THEME_COLORS.inkMuted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
    paddingLeft: 10,
  },
  origin: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    marginTop: 12,
  },
  originDot: {
    borderRadius: 3,
    height: 6,
    width: 6,
  },
  originLabel: {
    alignItems: "center",
    flexDirection: "row",
    flexShrink: 1,
    gap: 6,
  },
  originText: {
    color: THEME_COLORS.inkMuted,
    fontSize: 11,
  },
  partOfSpeech: {
    borderColor: "rgba(153, 140, 118, 0.6)",
    borderRadius: 999,
    borderWidth: 1,
    color: THEME_COLORS.inkMuted,
    fontSize: 11,
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 1,
  },
  sense: {
    color: THEME_COLORS.ink,
    fontSize: 15,
    lineHeight: 22,
  },
  senses: {
    gap: 4,
  },
  /**
   * 地の色は Android の elevation の影のため（影は背景のある View にしか付かない）。上に紙のグラデーションを重ねる
   */
  sheet: {
    backgroundColor: THEME_COLORS.paperDeep,
    borderRadius: 12,
    elevation: 8,
    shadowColor: "#000000",
    shadowOffset: { height: 14, width: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
  },
  sheetClip: {
    borderRadius: 12,
    flex: 1,
    overflow: "hidden",
  },
  source: {
    color: THEME_COLORS.inkFaint,
    fontFamily: THEME_FONTS.reading,
    fontSize: 12,
    fontStyle: "italic",
    marginTop: 12,
    textAlign: "center",
  },
  stackLayer: {
    borderRadius: 12,
    bottom: 0,
    elevation: 4,
    left: 0,
    position: "absolute",
    right: 0,
    shadowColor: "#000000",
    shadowOffset: { height: 10, width: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 14,
    top: 0,
  },
  surfaceLarge: {
    color: THEME_COLORS.ink,
    flexShrink: 1,
    fontFamily: THEME_FONTS.readingSemiBold,
    fontSize: 30,
    lineHeight: 38,
    textAlign: "center",
  },
  surfaceRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
  },
  surfaceSmall: {
    color: THEME_COLORS.ink,
    fontFamily: THEME_FONTS.readingSemiBold,
    fontSize: 17,
  },
  /**
   * 発音のボタン（36）と同じ幅。語句を中央に保つ
   */
  surfaceSpacer: {
    width: 36,
  },
})
