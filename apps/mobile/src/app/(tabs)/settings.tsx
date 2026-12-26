import { Ionicons } from "@expo/vector-icons"
import { useFocusEffect } from "@react-navigation/native"
import { useRouter } from "expo-router"
import { useCallback, useRef, useState } from "react"
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"

import type { GetUserGoalResponse } from "@repo/api-schema"

import { GoalForm } from "@/components/features/learning-record/GoalForm"
import { TimezonePickerModal } from "@/components/features/learning-record/TimezonePickerModal"
import { ReminderSection } from "@/components/features/study-reminder/ReminderSection"
import { appStyles } from "@/components/ui/app-styles"
import { SecondaryButton } from "@/components/ui/SecondaryButton"
import { MIN_TOUCH_SIZE, THEME_COLORS } from "@/const/design-theme"
import { signOut } from "@/features/auth/auth.session"
import { learningRecordApi } from "@/features/learning-record/learning-record.api"
import { shouldListLegalDocument } from "@/features/legal/legal-document-visibility"
import { LEGAL_DOCUMENTS } from "@/features/legal/legal-documents"
import { userApi } from "@/features/user/user.api"
import { openInAppBrowser } from "@/libs/in-app-browser"

type SettingsData = {
  goal: GetUserGoalResponse["goal"]
  timezone: string
}

/**
 * 設定の区画の見出しを表示する
 */
function SectionTitle({ children }: { children: string }) {
  return <Text accessibilityRole="header" style={styles.sectionTitle}>{children}</Text>
}

/**
 * 設定のタブ。目標・リマインダー・タイムゾーンの設定と、ログアウトのボタン、規約とポリシーの 4 つの文書へのリンク、アカウントの削除のボタンを表示する。
 * タイムゾーンを押すと選ぶモーダルを開いて保存し、ログアウトを押すとログアウトし、文書を押すとその web の頁をアプリの中のブラウザで開き、
 * アカウントを削除を押すと削除の確認の画面を開く。画面を開くたびに目標とタイムゾーンを取り直す
 */
export default function SettingsScreen() {
  const router = useRouter()
  const [settingsData, setSettingsData] = useState<SettingsData | null>(null)
  const [hasError, setHasError] = useState(false)
  /**
   * 取得のたびに進める。目標のフォームの key にして、取得した値を初期値に作り直す
   */
  const [loadCount, setLoadCount] = useState(0)
  const [isTimezonePickerVisible, setIsTimezonePickerVisible] = useState(false)
  const [isSavingTimezone, setIsSavingTimezone] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const requestSeqRef = useRef(0)

  /**
   * 目標とユーザーのタイムゾーンを取得して表示し、目標のフォームを取得した値で作り直す。後から別の取得を始めていたら結果を捨てる
   */
  const fetchSettings = useCallback(async () => {
    const requestSeq = ++requestSeqRef.current
    try {
      const [{ goal }, user] = await Promise.all([learningRecordApi.getGoal(), userApi.get()])
      if (requestSeq !== requestSeqRef.current) return
      setSettingsData({ goal, timezone: user.timezone })
      setLoadCount(count => count + 1)
      setHasError(false)
    } catch (error) {
      if (requestSeq !== requestSeqRef.current) return
      /**
       * 表示中のデータがあれば残す（エラーの表示は初回の取得に失敗したときだけ）
       */
      console.warn("Failed to fetch settings:", error)
      setHasError(true)
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      void fetchSettings()
    }, [fetchSettings]),
  )

  /**
   * エラーの表示を消して、設定を取り直す
   */
  const reloadSettings = () => {
    setHasError(false)
    void fetchSettings()
  }

  /**
   * タイムゾーンを保存する。画面の値を先に変え、保存できたらモーダルを閉じ、失敗したら元の値に戻してアラートを出す。
   * 今と同じタイムゾーンならモーダルを閉じるだけにする
   */
  const changeTimezone = async (nextTimezone: string) => {
    if (settingsData === null) return
    const previousTimezone = settingsData.timezone
    if (nextTimezone === previousTimezone) {
      setIsTimezonePickerVisible(false)
      return
    }
    setSettingsData({ ...settingsData, timezone: nextTimezone })
    setIsSavingTimezone(true)
    try {
      const user = await userApi.updateTimezone(nextTimezone)
      setSettingsData(current => (current ? { ...current, timezone: user.timezone } : current))
      setIsTimezonePickerVisible(false)
    } catch (error) {
      console.warn("Failed to update timezone:", error)
      setSettingsData(current => (current ? { ...current, timezone: previousTimezone } : current))
      Alert.alert("タイムゾーンを保存できませんでした", "時間をおいて再度お試しください。")
    } finally {
      setIsSavingTimezone(false)
    }
  }

  /**
   * ログアウトし、終わるまでボタンをログアウト中の表示にする（ログイン状態が変わるとログイン画面へ移る）
   */
  const pressSignOut = async () => {
    setIsSigningOut(true)
    try {
      await signOut()
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <SafeAreaView edges={["top"]} style={appStyles.screen}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>設定</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {settingsData === null ? (
          hasError ? (
            <View style={styles.status}>
              <Text style={styles.message}>読み込めませんでした。</Text>
              <View style={styles.reload}>
                <SecondaryButton label="再読み込み" onPress={reloadSettings} />
              </View>
            </View>
          ) : (
            <View style={styles.status}>
              <ActivityIndicator color={THEME_COLORS.amber} />
            </View>
          )
        ) : (
          <>
            <SectionTitle>目標</SectionTitle>
            <GoalForm key={loadCount} goal={settingsData.goal} />

            <SectionTitle>リマインダー</SectionTitle>
            <ReminderSection />

            <SectionTitle>タイムゾーン</SectionTitle>
            <Pressable
              accessibilityHint="タイムゾーンを選び直す"
              accessibilityRole="button"
              style={({ pressed }) => [appStyles.card, styles.cardBody, styles.rowBetween, pressed && styles.cardPressed]}
              onPress={() => setIsTimezonePickerVisible(true)}
            >
              <View style={styles.flex}>
                <Text style={styles.rowTitle}>{settingsData.timezone}</Text>
                <Text style={styles.hint}>学習した日付はこのタイムゾーンで決まります。</Text>
              </View>
              <Ionicons color={THEME_COLORS.fgFaint} name="chevron-forward" size={18} />
            </Pressable>
            <TimezonePickerModal
              currentTimezone={settingsData.timezone}
              isSaving={isSavingTimezone}
              isVisible={isTimezonePickerVisible}
              onClose={() => setIsTimezonePickerVisible(false)}
              onSelect={timezone => void changeTimezone(timezone)}
            />
          </>
        )}

        <SectionTitle>アカウント</SectionTitle>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: isSigningOut }}
          disabled={isSigningOut}
          style={({ pressed }) => [appStyles.card, styles.cardBody, pressed && styles.cardPressed, isSigningOut && styles.disabled]}
          onPress={() => void pressSignOut()}
        >
          <Text style={styles.rowTitle}>{isSigningOut ? "ログアウトしています…" : "ログアウト"}</Text>
        </Pressable>

        <SectionTitle>規約とポリシー</SectionTitle>
        <View style={[appStyles.card, styles.legalCard]}>
          {LEGAL_DOCUMENTS.filter((document) => shouldListLegalDocument(document.slug, Platform.OS)).map((document, index) => (
            <View key={document.slug}>
              {index > 0 && <View style={appStyles.divider} />}
              <Pressable
                accessibilityRole="link"
                style={({ pressed }) => [styles.legalRow, styles.rowBetween, pressed && styles.cardPressed]}
                onPress={() => openInAppBrowser(document.url)}
              >
                <Text style={styles.rowTitle}>{document.title}</Text>
                <Ionicons color={THEME_COLORS.fgFaint} name="open-outline" size={16} />
              </Pressable>
            </View>
          ))}
        </View>

        <View style={styles.danger}>
          <Text accessibilityRole="header" style={styles.dangerTitle}>危険な操作</Text>
          <View style={styles.dangerBody}>
            <Text style={styles.rowTitle}>アカウントを削除する</Text>
            <Text style={styles.hint}>学習の記録・目標・リマインダーの設定がすべて削除され、元に戻せません。</Text>
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [styles.dangerButton, pressed && styles.dangerButtonPressed]}
              onPress={() => router.push("/settings/delete-account")}
            >
              <Text style={styles.dangerButtonText}>アカウントを削除</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  cardBody: {
    padding: 16,
  },
  cardPressed: {
    backgroundColor: THEME_COLORS.raised,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  danger: {
    borderColor: "rgba(240, 140, 140, 0.4)",
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 28,
  },
  dangerBody: {
    padding: 16,
  },
  dangerButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    borderColor: "rgba(240, 140, 140, 0.6)",
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  dangerButtonPressed: {
    backgroundColor: THEME_COLORS.wrongWash,
  },
  dangerButtonText: {
    color: THEME_COLORS.wrong,
    fontSize: 14,
  },
  dangerTitle: {
    borderBottomWidth: 1,
    borderColor: "rgba(240, 140, 140, 0.3)",
    color: THEME_COLORS.wrong,
    fontSize: 15,
    fontWeight: "600",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  disabled: {
    opacity: 0.6,
  },
  flex: {
    flex: 1,
  },
  header: {
    height: 56,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  hint: {
    color: THEME_COLORS.fgMuted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  /**
   * 押した行の塗りがカードの角丸からはみ出さないように切る
   */
  legalCard: {
    overflow: "hidden",
  },
  legalRow: {
    minHeight: MIN_TOUCH_SIZE,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  message: {
    color: THEME_COLORS.fg,
    fontSize: 15,
    textAlign: "center",
  },
  reload: {
    marginTop: 16,
    minWidth: 160,
  },
  rowBetween: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  rowTitle: {
    color: THEME_COLORS.fg,
    fontSize: 15,
  },
  sectionTitle: {
    color: THEME_COLORS.fgMuted,
    fontSize: 13,
    marginBottom: 8,
    marginTop: 24,
  },
  status: {
    alignItems: "center",
    paddingVertical: 40,
  },
  title: {
    color: THEME_COLORS.fg,
    fontSize: 20,
    fontWeight: "600",
  },
})
