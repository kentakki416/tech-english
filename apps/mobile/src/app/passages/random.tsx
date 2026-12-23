import { useRouter } from "expo-router"
import { useEffect } from "react"
import { ActivityIndicator, StyleSheet, View } from "react-native"

import { AppBackdrop } from "@/components/ui/AppBackdrop"
import { THEME_COLORS } from "@/const/design-theme"
import { useAuthStore } from "@/features/auth/auth.store"
import { EMPTY_PASSAGE_FILTER } from "@/features/passage/passage-query"
import { passageApi } from "@/features/passage/passage.api"
import { STUDY_REMINDER_HREF } from "@/features/study-reminder/study-reminder.schedule"
import { useStudyReminderStore } from "@/features/study-reminder/study-reminder.store"

/**
 * 静的なルートの `passages/random` は動的な `passages/[id]` より優先して照合される（expo-router の仕様）
 */

/**
 * 公開中の問題からランダムに選んだ 1 問の開始確認に置き換える画面。選ぶ間は読み込み中を表示し、公開中の問題が無い・取得に失敗したときは読解のタブへ戻る。
 * 取得の間に強制ログアウトになったら、ログイン後にもう一度開くよう遷移先を残す
 */
export default function RandomPassageScreen() {
  const router = useRouter()

  useEffect(() => {
    let isActive = true
    /**
     * 公開中の問題からランダムに 1 問選んで、その開始確認に置き換える。無い・選べないときは読解のタブへ戻る（強制ログアウトでは遷移先を残すだけにする）
     */
    const openRandomPassage = async () => {
      try {
        const id = await passageApi.getRandom(EMPTY_PASSAGE_FILTER)
        if (!isActive) return
        if (id === null) {
          /**
           * `replace` だとルートのスタックにタブがもう 1 つ積まれるので `dismissTo`。
           * 通知から開いてスタックにタブが無いときは、dismissTo が置き換えにしてくれる
           */
          router.dismissTo("/passages")
          return
        }
        router.replace({ params: { id: String(id) }, pathname: "/passages/[id]" })
      } catch (error) {
        /**
         * refresh に失敗して強制ログアウトになった（起動時はトークンがあるだけでログイン中になるため、通知のタップで
         * 開いたときはここで初めて切れていると分かる）。遷移先を戻し、ログイン後に useNotificationRedirect がもう一度開く
         * （ログイン画面へは Stack.Protected が移す）
         */
        if (useAuthStore.getState().status === "signedOut") {
          useStudyReminderStore.getState().setPendingHref(STUDY_REMINDER_HREF)
          return
        }
        console.warn("Failed to pick a random passage:", error)
        if (isActive) router.dismissTo("/passages")
      }
    }
    void openRandomPassage()
    return () => {
      isActive = false
    }
  }, [router])

  return (
    <View style={styles.screen}>
      <AppBackdrop />
      <ActivityIndicator color={THEME_COLORS.amber} />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
  },
})
