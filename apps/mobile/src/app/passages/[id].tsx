import { isAxiosError } from "axios"
import { useLocalSearchParams, useRouter } from "expo-router"
import { useEffect, useState } from "react"
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"

import { getPassagePathParamSchema, type GetPassageResponse } from "@repo/api-schema"

import { DifficultyMeter } from "@/components/features/passage/DifficultyMeter"
import { ResumeNotice } from "@/components/features/passage/ResumeNotice"
import { SourceMeta } from "@/components/features/passage/SourceMeta"
import { DailyLimitGuidance } from "@/components/features/plan/DailyLimitGuidance"
import { appStyles } from "@/components/ui/app-styles"
import { AppBackdrop } from "@/components/ui/AppBackdrop"
import { PrimaryButton } from "@/components/ui/PrimaryButton"
import { SecondaryButton } from "@/components/ui/SecondaryButton"
import { MIN_TOUCH_SIZE, THEME_COLORS, THEME_FONTS } from "@/const/design-theme"
import { readAttemptProgress } from "@/features/attempt/attempt-progress"
import { attemptApi } from "@/features/attempt/attempt.api"
import { useAttemptStore } from "@/features/attempt/attempt.store"
import { passageApi } from "@/features/passage/passage.api"
import { findStartAttemptLimitDetail } from "@/features/plan/daily-limit-guidance"
import { formatSeconds } from "@/libs/format"

/**
 * 「閉じる」の文字の行の高さ
 */
const CLOSE_LINE_HEIGHT = 22

type ResumeSummary = {
  answeredCount: number
  elapsedSeconds: number
  expiryRemainingMs: number
}

type LoadState =
  | { kind: "error" }
  | { kind: "loading" }
  | { kind: "notFound" }
  | { kind: "ready", passage: GetPassageResponse, resume: ResumeSummary | null }

/**
 * 問題に期限内の挑戦中があれば、端末に保存した途中経過から再開の案内（回答した数・経過秒数・期限までの残り）を作る。挑戦中が無ければ null を返す
 */
const buildResumeSummary = async (passage: GetPassageResponse): Promise<ResumeSummary | null> => {
  const inProgressAttempt = passage.in_progress_attempt
  if (!inProgressAttempt) return null
  const attemptProgress = await readAttemptProgress(inProgressAttempt.id)
  return {
    answeredCount: attemptProgress ? Object.keys(attemptProgress.answers).length : 0,
    elapsedSeconds: attemptProgress?.elapsedSeconds ?? 0,
    /**
     * 端末の時計のずれを補正した現在時刻は `Date.now() + (server_now − 取得時の Date.now())` で、
     * 取得した直後は server_now そのものになる（端末の時計に依存しない）
     */
    expiryRemainingMs: Date.parse(inProgressAttempt.expires_at) - Date.parse(passage.server_now),
  }
}

/**
 * 問題の開始確認の画面。出典・題名・難易度・英単語数・制限時間・設問の数と、注意書きか挑戦中の再開の案内を表示し、本文はまだ見せない。
 * 「開始する」「再開する」で挑戦を始めて解答画面に置き換え、「閉じる」で閉じる。
 * 公開を終了した問題（can_start が false。API は自分の挑戦中があるときだけ返す）は「再開する」だけを出し、開始のボタンは出さない。
 * Free の 1 日の上限に開いた時点で当たっているか、「開始する」で当たったら、注意書きとボタンの代わりに上限の案内を出す
 */
export default function PassageStartScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ id: string }>()
  const parsedId = getPassagePathParamSchema.safeParse({ id: params.id })
  const passageId = parsedId.success ? parsedId.data.id : null
  const setStoreAttempt = useAttemptStore((state) => state.setStoreAttempt)

  const [loadState, setLoadState] = useState<LoadState>({ kind: "loading" })
  const [reloadCount, setReloadCount] = useState(0)
  const [isStarting, setIsStarting] = useState(false)
  const [dailyLimitFromStartError, setDailyLimitFromStartError] = useState<number | null>(null)

  useEffect(() => {
    if (passageId === null) return
    let isActive = true
    /**
     * 問題の詳細と、挑戦中なら再開の案内を取得して表示する。存在しない（404）なら notFound、ほかの失敗は error にする。画面を離れた後に届いた結果は捨てる
     */
    const fetchPassage = async () => {
      try {
        const passage = await passageApi.getDetail(passageId)
        const resume = await buildResumeSummary(passage)
        if (isActive) setLoadState({ kind: "ready", passage, resume })
      } catch (error) {
        if (!isActive) return
        if (isAxiosError(error) && error.response?.status === 404) {
          setLoadState({ kind: "notFound" })
          return
        }
        console.warn("Failed to fetch passage:", error)
        setLoadState({ kind: "error" })
      }
    }
    void fetchPassage()
    return () => {
      isActive = false
    }
  }, [passageId, reloadCount])

  /**
   * 開始確認を閉じて前の画面に戻る。戻り先が無ければ読解のタブに置き換える
   */
  const closePassageStart = () => {
    if (router.canGoBack()) router.back()
    /**
     * 通知などから直接開いて戻り先が無いときは読解のタブへ
     */
    else router.replace("/passages")
  }

  /**
   * 読み込み中の表示に戻して、問題を取り直す
   */
  const reloadPassage = () => {
    setLoadState({ kind: "loading" })
    setReloadCount(count => count + 1)
  }

  /**
   * 問題の挑戦を始め（期限内の挑戦中があればそれを受け取り）、store に入れて解答画面に置き換える。
   * Free の 1 日の上限に当たったら上限の案内に替え、ほかの失敗はアラートを出す
   */
  const startAttempt = async (id: number) => {
    setIsStarting(true)
    try {
      const attempt = await attemptApi.start(id)
      setStoreAttempt(attempt)
      router.replace(`/attempts/${attempt.id}`)
    } catch (error) {
      const limitDetail = findStartAttemptLimitDetail(error)
      if (limitDetail) {
        setDailyLimitFromStartError(limitDetail.meta.limit)
        return
      }
      console.warn("Failed to start attempt:", error)
      Alert.alert("開始できませんでした", "時間をおいて再度お試しください。")
    } finally {
      setIsStarting(false)
    }
  }

  /**
   * 不正な ID は API の 404 と同じ表示にする
   */
  const screenState: LoadState = passageId === null ? { kind: "notFound" } : loadState
  const dailyLimitOnOpen = screenState.kind === "ready" ? screenState.passage.daily_new_passage_limit : null
  const reachedDailyLimit = dailyLimitOnOpen?.is_reached ? dailyLimitOnOpen.limit : dailyLimitFromStartError

  return (
    <SafeAreaView edges={["top", "bottom"]} style={appStyles.screen}>
      <AppBackdrop />
      <View style={styles.grabber} />
      <View style={styles.header}>
        <Pressable accessibilityRole="button" style={styles.closeTouchArea} onPress={closePassageStart}>
          <Text style={styles.close}>閉じる</Text>
        </Pressable>
      </View>

      {screenState.kind === "loading" && (
        <View style={styles.center}>
          <ActivityIndicator color={THEME_COLORS.amber} />
        </View>
      )}

      {screenState.kind === "notFound" && (
        <View style={styles.center}>
          <Text style={styles.message}>この問題は表示できません。</Text>
          <View style={styles.messageAction}>
            <SecondaryButton label="閉じる" onPress={closePassageStart} />
          </View>
        </View>
      )}

      {screenState.kind === "error" && (
        <View style={styles.center}>
          <Text style={styles.message}>問題を読み込めませんでした。</Text>
          <View style={styles.messageAction}>
            <SecondaryButton label="再読み込み" onPress={reloadPassage} />
          </View>
        </View>
      )}

      {screenState.kind === "ready" && (
        <>
          <ScrollView contentContainerStyle={styles.content}>
            <SourceMeta name={screenState.passage.attribution.source_name} />
            <Text accessibilityRole="header" style={styles.title}>{screenState.passage.title}</Text>

            <View style={styles.facts}>
              <View style={styles.fact}>
                <Text style={appStyles.caption}>難易度</Text>
                <View style={styles.factMeter}><DifficultyMeter level={screenState.passage.difficulty} /></View>
              </View>
              <View style={styles.fact}>
                <Text style={appStyles.caption}>英単語数</Text>
                <Text style={styles.factValue}>{screenState.passage.word_count}<Text style={styles.factUnit}> 語</Text></Text>
              </View>
              <View style={styles.fact}>
                <Text style={appStyles.caption}>制限時間</Text>
                <Text style={styles.factValue}>{formatSeconds(screenState.passage.time_limit_seconds)}</Text>
              </View>
              <View style={styles.fact}>
                <Text style={appStyles.caption}>設問</Text>
                <Text style={styles.factValue}>{screenState.passage.question_count}<Text style={styles.factUnit}> 問</Text></Text>
              </View>
            </View>

            {reachedDailyLimit !== null ? (
              /**
               * 開いた時点で出すときは題名から読めるよう読み上げの位置を動かさず、押した「開始する」が消えるときだけ見出しへ移す
               */
              <DailyLimitGuidance limit={reachedDailyLimit} shouldMoveFocus={!dailyLimitOnOpen?.is_reached} />
            ) : screenState.resume ? (
              /**
               * 経過秒数と回答数は端末に保存した途中経過から出す（別の端末で始めた挑戦は保存が無いので 0）
               */
              <ResumeNotice
                answeredCount={screenState.resume.answeredCount}
                canStart={screenState.passage.can_start}
                elapsedSeconds={screenState.resume.elapsedSeconds}
                expiryRemainingMs={screenState.resume.expiryRemainingMs}
                questionCount={screenState.passage.question_count}
                timeLimitSeconds={screenState.passage.time_limit_seconds}
              />
            ) : (
              <View style={styles.notes}>
                <Text style={styles.note}>「開始する」を押すとタイマーが動き、本文が表示されます。</Text>
                <Text style={styles.note}>アプリを閉じている間と一時停止中はタイマーが止まります。</Text>
                <Text style={styles.note}>時間が過ぎても解き続けられます（超過時間が記録されます）。</Text>
              </View>
            )}
            <Text style={styles.attribution}>
              出典：{screenState.passage.attribution.source_name}（{screenState.passage.attribution.license_spdx}）。一部を抜粋・改変しています。
            </Text>
          </ScrollView>
          {reachedDailyLimit === null && (screenState.passage.can_start || screenState.resume) && (
            <View style={styles.footer}>
              <PrimaryButton
                isDisabled={isStarting}
                label={screenState.resume ? "再開する" : "開始する"}
                onPress={async () => startAttempt(screenState.passage.id)}
              />
            </View>
          )}
        </>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  attribution: {
    color: THEME_COLORS.fgFaint,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 24,
  },
  center: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  close: {
    color: THEME_COLORS.fgMuted,
    fontSize: 15,
    lineHeight: CLOSE_LINE_HEIGHT,
  },
  /**
   * 並びの中では文字の高さだけを占め、押せる範囲のはみ出した分は上下に重ねる
   */
  closeTouchArea: {
    alignItems: "flex-end",
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
    marginVertical: -(MIN_TOUCH_SIZE - CLOSE_LINE_HEIGHT) / 2,
    minWidth: MIN_TOUCH_SIZE,
  },
  content: {
    padding: 20,
  },
  fact: {
    borderColor: THEME_COLORS.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 12,
    width: "50%",
  },
  factMeter: {
    marginTop: 6,
  },
  factUnit: {
    color: THEME_COLORS.fgMuted,
    fontSize: 13,
    fontWeight: "400",
  },
  factValue: {
    color: THEME_COLORS.fg,
    fontSize: 20,
    fontWeight: "600",
    marginTop: 4,
  },
  facts: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: THEME_COLORS.line,
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 20,
  },
  footer: {
    padding: 16,
  },
  grabber: {
    alignSelf: "center",
    backgroundColor: THEME_COLORS.lineStrong,
    borderRadius: 2,
    height: 4,
    marginTop: 8,
    width: 40,
  },
  /**
   * 「閉じる」の押せる範囲が下の本文にはみ出すので、本文より上に重ねる
   */
  header: {
    alignItems: "flex-end",
    paddingHorizontal: 16,
    paddingTop: 8,
    zIndex: 1,
  },
  message: {
    color: THEME_COLORS.fg,
    fontSize: 15,
    textAlign: "center",
  },
  messageAction: {
    marginTop: 16,
    minWidth: 160,
  },
  note: {
    color: THEME_COLORS.fgMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  notes: {
    gap: 6,
    marginTop: 20,
  },
  title: {
    color: THEME_COLORS.fg,
    fontFamily: THEME_FONTS.readingSemiBold,
    fontSize: 28,
    lineHeight: 36,
    marginTop: 12,
  },
})
