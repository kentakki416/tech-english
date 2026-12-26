import { Ionicons } from "@expo/vector-icons"
import * as Crypto from "expo-crypto"
import { useRouter } from "expo-router"
import { useState } from "react"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { useReducedMotion } from "react-native-reanimated"
import { SafeAreaView } from "react-native-safe-area-context"

import { appStyles } from "@/components/ui/app-styles"
import { PrimaryButton } from "@/components/ui/PrimaryButton"
import { SecondaryButton } from "@/components/ui/SecondaryButton"
import { SoundEffectToggle } from "@/components/ui/SoundEffectToggle"
import { MIN_TOUCH_SIZE, THEME_COLORS } from "@/const/design-theme"
import { useSoundEffects } from "@/features/sound-effect/use-sound-effects"
import { usePronunciation } from "@/features/vocabulary/use-pronunciation"
import { buildVocabularyLimitNotices, shouldShowNextDueDate, type VocabularyBlockingLimits } from "@/features/vocabulary/vocabulary-limit"
import { vocabularyApi } from "@/features/vocabulary/vocabulary.api"
import { formatDayLabel } from "@/libs/format"

import { FlashCard } from "./FlashCard"
import { CardStackBehind, PaperSheet, type VocabularyCard } from "./PaperCard"
import { type CardAnswer, ProgressSquares, SessionReview } from "./SessionReview"
import { VocabularyLimitNotice } from "./VocabularyLimitNotice"

/**
 * 上部バーの左（「‹ 単語帳」）と右（効果音）の幅。進み具合を中央に置くため左右で揃える
 */
const HEADER_SIDE_WIDTH = 100

/**
 * 単語帳の 1 回分の上部バーに、「単語帳」の戻るボタン（押すと前の画面に戻る）と、何枚目か（total が 0 なら出さない）、
 * 効果音のボタン（sound を渡したときだけ）を表示する
 */
export function SessionTopBar({
  answeredCount,
  sound,
  total,
}: {
  answeredCount: number
  sound?: { isEnabled: boolean, toggle: () => void }
  total: number
}) {
  const router = useRouter()
  const position = Math.min(answeredCount + 1, total)
  return (
    <View style={styles.header}>
      <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.back}>
        <Ionicons color={THEME_COLORS.fgMuted} name="chevron-back" size={18} />
        <Text style={styles.backText}>単語帳</Text>
      </Pressable>
      {total > 0 ? (
        <Text accessibilityLabel={`${total} 枚中 ${position} 枚目`} style={styles.count}>
          {position}
          <Text style={styles.countTotal}> / {total}</Text>
        </Text>
      ) : <View />}
      <View style={styles.headerRight}>
        {sound && <SoundEffectToggle isEnabled={sound.isEnabled} onToggle={sound.toggle} />}
      </View>
    </View>
  )
}

/**
 * 今日の分を終えたことと、次の復習の日（あれば）と、新しい単語が明日また出るか問題を解くと増えるかを表示し、
 * Free の上限で止めた日は上限の案内（blockingLimits から作る）を出す。「問題を解く」（上限の日は「読解の一覧へ」）で読解のタブへ、「単語帳のトップへ」で前の画面へ戻る
 */
function SessionDone({
  blockingLimits,
  newWordsResumeTomorrow,
  nextDueDate,
}: {
  blockingLimits: VocabularyBlockingLimits
  newWordsResumeTomorrow: boolean
  nextDueDate: string | null
}) {
  const router = useRouter()
  const isNewWordStopped = newWordsResumeTomorrow || blockingLimits.vocabulary_cards !== null
  const doneLead = [
    nextDueDate && shouldShowNextDueDate(blockingLimits) ? `次の復習は ${formatDayLabel(nextDueDate)} です。` : "",
    newWordsResumeTomorrow ? "新しい単語は明日また出ます。" : "",
    isNewWordStopped ? "" : "問題を解くと、新しい単語が増えます。",
  ].join("")
  return (
    <View style={styles.done}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.doneDeck}>
        <CardStackBehind count={2} />
        <PaperSheet style={styles.doneCard}>
          <View style={styles.doneCardBody}><Text style={styles.doneCardText}>All done.</Text></View>
        </PaperSheet>
      </View>
      <Text accessibilityRole="header" style={styles.doneTitle}>今日の分は終わりました</Text>
      {doneLead !== "" && <Text style={styles.doneLead}>{doneLead}</Text>}
      {buildVocabularyLimitNotices(blockingLimits).map(notice => <VocabularyLimitNotice key={notice.heading} notice={notice} />)}
      <View style={styles.doneActions}>
        {/**
          * 1 回分はタブの上に積んだスタックなので、dismissTo で読解のタブへ戻る
          */}
        <PrimaryButton label={isNewWordStopped ? "読解の一覧へ" : "問題を解く"} onPress={() => router.dismissTo("/passages")} />
        <SecondaryButton label="単語帳のトップへ" onPress={() => router.back()} />
      </View>
    </View>
  )
}

/**
 * 単語帳の 1 回分を表示する。カードを 1 枚ずつ出して答えさせ、全部答えたらふりかえりを、カードが無ければ今日の分が終わったことを出す。
 * 答えたら保存を待たずに次のカードへ進む。保存は 1 枚ずつ行い、失敗したカードはふりかえりで同じ clientReviewId で送り直せる
 */
export function VocabularySession({
  blockingLimits,
  cards,
  newWordsResumeTomorrow,
  nextDueDate,
  todayRemainingCount,
  onNextSession,
}: {
  /**
   * カードが無いときに、Free の上限で今日の単語帳を止めているもの（api の summary の blocking_limits）
   */
  blockingLimits: VocabularyBlockingLimits
  cards: VocabularyCard[]
  /**
   * カードが無いときに、新しい単語を 1 日の上限まで出し終え、まだ出ていない単語が明日また出る日か
   */
  newWordsResumeTomorrow: boolean
  nextDueDate: string | null
  /**
   * この 1 回分を答え終えた後に、今日まだ出せる枚数
   */
  todayRemainingCount: number
  onNextSession: () => void
}) {
  const [answers, setAnswers] = useState<CardAnswer[]>([])
  const isReducedMotion = useReducedMotion()
  const soundEffects = useSoundEffects()
  const pronunciation = usePronunciation()
  const currentCard = cards[answers.length]

  /**
   * 1 枚の答えを API に保存し、結果（saved か failed）をその答えの saveStatus に入れる
   */
  const save = async (cardAnswer: CardAnswer) => {
    let saveStatus: CardAnswer["saveStatus"] = "saved"
    try {
      await vocabularyApi.review({
        active_seconds: cardAnswer.activeSeconds,
        client_review_id: cardAnswer.clientReviewId,
        grade: cardAnswer.grade,
        lemma: cardAnswer.lemma,
      })
    } catch (error) {
      console.warn("Failed to save vocabulary review:", error)
      saveStatus = "failed"
    }
    setAnswers(previous => previous.map(item => (item.clientReviewId === cardAnswer.clientReviewId ? { ...item, saveStatus } : item)))
  }

  /**
   * 今のカードに grade で答える。答えを保存中として足して次のカードへ進め、保存を始める
   */
  const answer = (grade: CardAnswer["grade"], activeSeconds: number) => {
    if (!currentCard) return
    const newAnswer: CardAnswer = { activeSeconds, clientReviewId: Crypto.randomUUID(), grade, lemma: currentCard.lemma, saveStatus: "saving" }
    setAnswers(previous => [...previous, newAnswer])
    void save(newAnswer)
  }

  /**
   * 保存に失敗した答えを保存中に戻して、同じ clientReviewId でもう一度送る
   */
  const retryFailedSaves = () => {
    const failedAnswers = answers.filter(item => item.saveStatus === "failed")
    setAnswers(previous => previous.map(item => (item.saveStatus === "failed" ? { ...item, saveStatus: "saving" } : item)))
    for (const failedAnswer of failedAnswers) void save(failedAnswer)
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} style={appStyles.screen}>
      <SessionTopBar answeredCount={answers.length} sound={soundEffects} total={cards.length} />
      {cards.length === 0 ? (
        <View style={styles.body}>
          <SessionDone blockingLimits={blockingLimits} newWordsResumeTomorrow={newWordsResumeTomorrow} nextDueDate={nextDueDate} />
        </View>
      ) : currentCard ? (
        <>
          <View style={styles.progress}><ProgressSquares answers={answers} total={cards.length} /></View>
          <View style={styles.body}>
            <FlashCard
              key={currentCard.lemma}
              card={currentCard}
              isFirst={answers.length === 0}
              isReducedMotion={isReducedMotion}
              position={answers.length + 1}
              pronunciation={pronunciation}
              remainingCount={cards.length - answers.length - 1}
              total={cards.length}
              onAnswer={answer}
              onFlip={soundEffects.playFlip}
            />
          </View>
        </>
      ) : (
        <ScrollView contentContainerStyle={styles.reviewContent}>
          <SessionReview
            answers={answers}
            cards={cards}
            todayRemainingCount={todayRemainingCount}
            onNextSession={onNextSession}
            onRetrySave={retryFailedSaves}
          />
        </ScrollView>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  back: {
    alignItems: "center",
    flexDirection: "row",
    height: MIN_TOUCH_SIZE,
    width: HEADER_SIDE_WIDTH,
  },
  backText: {
    color: THEME_COLORS.fgMuted,
    fontSize: 14,
  },
  body: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  count: {
    color: THEME_COLORS.fg,
    fontSize: 15,
    fontVariant: ["tabular-nums"],
  },
  countTotal: {
    color: THEME_COLORS.fgFaint,
  },
  done: {
    alignItems: "center",
    gap: 10,
  },
  doneActions: {
    alignSelf: "stretch",
    gap: 10,
    marginTop: 18,
  },
  doneCard: {
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  doneCardBody: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
  },
  doneCardText: {
    color: THEME_COLORS.inkMuted,
    fontSize: 18,
    fontStyle: "italic",
  },
  doneDeck: {
    height: 140,
    marginBottom: 24,
    width: 220,
  },
  doneLead: {
    color: THEME_COLORS.fgMuted,
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
  },
  doneTitle: {
    color: THEME_COLORS.fg,
    fontSize: 18,
    fontWeight: "600",
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    height: 52,
    justifyContent: "space-between",
    paddingHorizontal: 12,
  },
  headerRight: {
    alignItems: "flex-end",
    width: HEADER_SIDE_WIDTH,
  },
  progress: {
    alignItems: "center",
    paddingTop: 4,
  },
  reviewContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingBottom: 24,
    paddingHorizontal: 16,
  },
})
