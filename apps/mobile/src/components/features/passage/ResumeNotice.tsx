import { StyleSheet, Text, View } from "react-native"

import { THEME_COLORS } from "@/const/design-theme"
import { formatSeconds } from "@/libs/format"

const HOUR_MS = 60 * 60 * 1000

/**
 * 挑戦の期限までの残りを、時間に切り上げた文にする。1 時間未満は「1 時間以内」にする（web の describeAttemptExpiry と同じ文）
 */
const buildExpiryText = (remainingMs: number): string =>
  remainingMs < HOUR_MS
    ? "あと 1 時間以内に期限切れになります。"
    : `あと ${Math.ceil(remainingMs / HOUR_MS)} 時間で期限切れになります。`

const UNPUBLISHED_TEXT = "この問題は公開を終了しています。この挑戦は再開して提出できますが、新しく始めることはできません。"

/**
 * 制限時間の残り秒数を「残り m:ss」の文にする。制限時間を過ぎている（負の値）ときは、過ぎた時間を「超過 +m:ss」にする
 */
const buildRemainingText = (remainingSeconds: number): string =>
  remainingSeconds < 0 ? `超過 +${formatSeconds(-remainingSeconds)}` : `残り ${formatSeconds(remainingSeconds)}`

/**
 * 途中の挑戦を再開できることを知らせる。制限時間の残り（過ぎていれば超過）・回答数・挑戦の期限までの残りを出し、
 * canStart でないときは、問題の公開が終わっていて新しくは始められないことも出す
 */
export function ResumeNotice({
  answeredCount,
  canStart,
  elapsedSeconds,
  expiryRemainingMs,
  questionCount,
  timeLimitSeconds,
}: {
  answeredCount: number
  canStart: boolean
  elapsedSeconds: number
  expiryRemainingMs: number
  questionCount: number
  timeLimitSeconds: number
}) {
  return (
    <View style={styles.resume}>
      <Text style={styles.title}>前回の続きから再開できます。</Text>
      <Text style={styles.text}>
        {`${buildRemainingText(timeLimitSeconds - elapsedSeconds)}、回答 ${answeredCount} / ${questionCount}。${buildExpiryText(expiryRemainingMs)}`}
      </Text>
      {!canStart && <Text style={styles.text}>{UNPUBLISHED_TEXT}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  resume: {
    backgroundColor: THEME_COLORS.amberWash,
    borderColor: "rgba(243, 178, 76, 0.4)",
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 20,
    padding: 14,
  },
  text: {
    color: THEME_COLORS.fgMuted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 4,
  },
  title: {
    color: THEME_COLORS.fg,
    fontSize: 14,
  },
})
