import { useFocusEffect } from "@react-navigation/native"
import { Image } from "expo-image"
import { useRouter } from "expo-router"
import { useCallback, useRef, useState } from "react"
import { ActivityIndicator, AppState, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"

import type { GetUserCalendarResponse, GetUserResponse, GetUserStatsResponse } from "@repo/api-schema"

import { GoalPanel } from "@/components/features/learning-record/GoalPanel"
import { MasterySummary } from "@/components/features/learning-record/MasterySummary"
import { RecentAttempts } from "@/components/features/learning-record/RecentAttempts"
import { StreakPanel } from "@/components/features/learning-record/StreakPanel"
import { StudyCalendar } from "@/components/features/learning-record/StudyCalendar"
import { TypeAccuracy } from "@/components/features/learning-record/TypeAccuracy"
import { appStyles } from "@/components/ui/app-styles"
import { PrimaryButton } from "@/components/ui/PrimaryButton"
import { SecondaryButton } from "@/components/ui/SecondaryButton"
import { Wordmark } from "@/components/ui/Wordmark"
import { THEME_COLORS } from "@/const/design-theme"
import { learningRecordApi } from "@/features/learning-record/learning-record.api"
import { userApi } from "@/features/user/user.api"

type HomeData = {
  calendar: GetUserCalendarResponse
  stats: GetUserStatsResponse
  user: GetUserResponse
}

const RECENT_ATTEMPT_COUNT = 3

/**
 * ユーザーのアバターを丸で表示する。画像が無ければ名前の頭文字を出す
 */
function UserAvatar({ user }: { user: GetUserResponse | null }) {
  const label = user?.name ?? "ユーザー"
  if (user?.avatar_url) {
    return <Image accessibilityLabel={label} contentFit="cover" source={{ uri: user.avatar_url }} style={styles.avatar} />
  }
  return (
    <View accessibilityLabel={label} accessibilityRole="image" style={styles.avatar}>
      <Text style={styles.avatarText}>{user?.name?.charAt(0).toUpperCase() ?? ""}</Text>
    </View>
  )
}

/**
 * マイページ。名前・アバター、読解の一覧とランダムに 1 問解くボタン（まだ何も学んでいなければ、代わりに単語帳から始める案内）、連続学習日数・目標・直近の挑戦のパネル、
 * 学習カレンダー・到達度（読解とこれまでの学習時間）・種類別の正答率を縦に並べて表示する。直近の挑戦と種類別の正答率は読解を提出した人だけに出す。
 * 直近の挑戦・カレンダーの日を押すとその結果や単語帳を、目標の編集で設定を開き、引っ張ると取り直す
 */
export default function HomeScreen() {
  const router = useRouter()
  const [homeData, setHomeData] = useState<HomeData | null>(null)
  const [hasError, setHasError] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  /**
   * 取得のたびに進める連番。古い取得の結果が後から届いたら捨てる
   */
  const requestSeqRef = useRef(0)

  /**
   * ユーザー・統計・学習カレンダーをまとめて取得して表示する。isPullToRefresh なら引っ張って更新の表示を出す。後から別の取得を始めていたら結果を捨てる
   */
  const fetchMyPage = useCallback(async (options?: { isPullToRefresh?: boolean }) => {
    const requestSeq = ++requestSeqRef.current
    if (options?.isPullToRefresh) setIsRefreshing(true)
    try {
      const [user, stats, calendar] = await Promise.all([userApi.get(), learningRecordApi.getStats(), learningRecordApi.getCalendar()])
      if (requestSeq !== requestSeqRef.current) return
      setHomeData({ calendar, stats, user })
      setHasError(false)
    } catch (error) {
      if (requestSeq !== requestSeqRef.current) return
      /**
       * 表示中のデータがあれば残す（エラーの表示は初回の取得に失敗したときだけ）
       */
      console.warn("Failed to fetch my page:", error)
      setHasError(true)
    } finally {
      if (requestSeq === requestSeqRef.current) setIsRefreshing(false)
    }
  }, [])

  /**
   * 問題を解いて戻ったときに反映させるため、フォーカスのたびに取り直す。フォーカス中にアプリが前面に戻ったときにも取り直す
   * （タブの画面はアンマウントされないので、バックグラウンドのまま日付をまたいで戻ったときに古い「今日」のままにしない）
   */
  useFocusEffect(
    useCallback(() => {
      void fetchMyPage()
      const subscription = AppState.addEventListener("change", (appState) => {
        if (appState === "active") void fetchMyPage()
      })
      return () => subscription.remove()
    }, [fetchMyPage]),
  )

  /**
   * エラーの表示を消して、マイページを取り直す
   */
  const reloadMyPage = () => {
    setHasError(false)
    void fetchMyPage()
  }

  /**
   * 設定のタブを開く
   */
  const openSettings = () => router.navigate("/settings")
  /**
   * 提出した挑戦の結果画面を開く
   */
  const openAttemptResult = (id: number) => router.push(`/attempts/${id}/result`)
  /**
   * ランダムに 1 問の開始確認を開く
   */
  const openRandomPassage = () => router.push("/passages/random")
  /**
   * 単語帳のタブを開く
   */
  const openVocabulary = () => router.navigate("/vocabulary")

  /**
   * 読解・単語帳・文法のどれもまだ学んでいない
   */
  const isFirstTime = homeData?.stats.has_study_record === false
  const hasReadingRecord = (homeData?.stats.totals.attempt_count ?? 0) > 0

  return (
    <SafeAreaView edges={["top"]} style={appStyles.screen}>
      <View style={styles.header}>
        <Wordmark />
        <UserAvatar user={homeData?.user ?? null} />
      </View>

      {homeData === null ? (
        hasError ? (
          <View style={styles.center}>
            <Text style={styles.message}>読み込めませんでした。</Text>
            <View style={styles.reload}>
              <SecondaryButton label="再読み込み" onPress={reloadMyPage} />
            </View>
          </View>
        ) : (
          <View style={styles.center}>
            <ActivityIndicator color={THEME_COLORS.amber} />
          </View>
        )
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              colors={[THEME_COLORS.amber]}
              refreshing={isRefreshing}
              tintColor={THEME_COLORS.amber}
              onRefresh={() => void fetchMyPage({ isPullToRefresh: true })}
            />
          }
        >
          <Text style={styles.name}>{homeData.user.name ?? "ユーザー"}</Text>

          {isFirstTime ? (
            <View style={styles.firstStepCard}>
              <Text style={styles.firstStepTitle}>単語帳から始めましょう</Text>
              <Text style={styles.firstStepText}>技術文書でよく出る単語を、カードをめくって覚えます。学ぶと、カレンダーに色が付きます。</Text>
              <View style={styles.firstStepAction}>
                <PrimaryButton label="単語帳から始める" onPress={openVocabulary} />
              </View>
            </View>
          ) : (
            <View style={styles.actions}>
              <View style={styles.listAction}>
                <SecondaryButton label="読解の一覧" onPress={() => router.navigate("/passages")} />
              </View>
              <View style={styles.randomAction}>
                <PrimaryButton label="ランダムに 1 問解く" onPress={openRandomPassage} />
              </View>
            </View>
          )}

          {/**
            * 続ける動機になる連続日数と目標のパネルを、カレンダー・到達度・種類別より先に置く
            */}
          <View style={[appStyles.card, styles.panel]}>
            <StreakPanel isEmpty={isFirstTime} streak={homeData.stats.streak} />
            <View style={appStyles.divider} />
            <GoalPanel goal={homeData.stats.goal} onEdit={openSettings} />
            {hasReadingRecord && (
              <>
                <View style={appStyles.divider} />
                <RecentAttempts
                  attempts={homeData.stats.recent_attempts.slice(0, RECENT_ATTEMPT_COUNT)}
                  onPressAttempt={openAttemptResult}
                  onShowAll={() => router.push("/history")}
                />
              </>
            )}
          </View>

          <View style={styles.section}>
            <StudyCalendar calendar={homeData.calendar} onPressAttempt={openAttemptResult} onPressVocabulary={openVocabulary} />
          </View>

          {/**
            * 読解を解いていなくても、単語帳などで学習した人にはこれまでの学習時間を出す
            */}
          {(hasReadingRecord || homeData.stats.totals.study_seconds > 0) && (
            <View style={styles.section}>
              <MasterySummary noAssist={homeData.stats.no_assist} totals={homeData.stats.totals} />
            </View>
          )}
          {hasReadingRecord && (
            <View style={styles.section}>
              <TypeAccuracy typeAccuracy={homeData.stats.type_accuracy} weakestQuestionType={homeData.stats.weakest_question_type} />
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  avatar: {
    alignItems: "center",
    backgroundColor: THEME_COLORS.raised,
    borderColor: THEME_COLORS.lineStrong,
    borderRadius: 16,
    borderWidth: 1,
    height: 32,
    justifyContent: "center",
    overflow: "hidden",
    width: 32,
  },
  avatarText: {
    color: THEME_COLORS.fg,
    fontWeight: "600",
  },
  center: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  firstStepAction: {
    marginTop: 16,
  },
  firstStepCard: {
    backgroundColor: THEME_COLORS.amberWash,
    borderColor: "rgba(243, 178, 76, 0.3)",
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 14,
    padding: 18,
  },
  firstStepText: {
    color: THEME_COLORS.fgMuted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 6,
  },
  firstStepTitle: {
    color: THEME_COLORS.fg,
    fontSize: 17,
    fontWeight: "600",
  },
  header: {
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: THEME_COLORS.line,
    flexDirection: "row",
    height: 52,
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  listAction: {
    flex: 1,
  },
  message: {
    color: THEME_COLORS.fg,
    fontSize: 15,
    textAlign: "center",
  },
  name: {
    color: THEME_COLORS.fg,
    fontSize: 20,
    fontWeight: "600",
  },
  panel: {
    marginTop: 20,
  },
  randomAction: {
    flex: 1.4,
  },
  reload: {
    marginTop: 16,
    minWidth: 160,
  },
  section: {
    borderColor: THEME_COLORS.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 24,
    paddingTop: 20,
  },
})
