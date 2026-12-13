import { StyleSheet, Text, View } from "react-native"

import type { GetUserStatsResponse } from "@repo/api-schema"

import { appStyles } from "@/components/ui/app-styles"
import { THEME_COLORS } from "@/const/design-theme"
import { formatAccuracyPercent, formatStudyTime } from "@/libs/format"

/**
 * 読解の数字の下の説明を 2 行で返す。1 行目は解いた問題と挑戦した回数（`解いた問題（挑戦 12 回）`）、
 * 2 行目は正答率とアシストなしの正答率（`正答率 72% · アシストなしでは 65%`）。まだ挑戦していなければ、挑戦した回数とアシストなしの正答率を添えない
 */
const describeReadingCaptions = (
  totals: GetUserStatsResponse["totals"],
  noAssist: GetUserStatsResponse["no_assist"],
): [string, string] => {
  const accuracy = `正答率 ${formatAccuracyPercent(totals.accuracy_percent)}`
  if (totals.attempt_count === 0) return ["解いた問題", accuracy]
  return [`解いた問題（挑戦 ${totals.attempt_count} 回）`, `${accuracy} · アシストなしでは ${formatAccuracyPercent(noAssist.accuracy_percent)}`]
}

/**
 * 到達度の区画に、読解の解いた問題の数と説明（挑戦した回数・正答率・アシストなしの正答率）を出し、見出しの行にこれまでの学習時間を添える（学習時間が 0 なら出さない）
 */
export function MasterySummary({
  noAssist,
  totals,
}: {
  noAssist: GetUserStatsResponse["no_assist"]
  totals: GetUserStatsResponse["totals"]
}) {
  return (
    <View>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={appStyles.sectionTitle}>到達度</Text>
        {totals.study_seconds > 0 && (
          <Text style={appStyles.caption}>
            これまでの学習時間 <Text style={styles.studyTime}>{formatStudyTime(totals.study_seconds)}</Text>
          </Text>
        )}
      </View>
      <Text style={[appStyles.caption, styles.skill]}>読解</Text>
      <Text style={styles.figure}>
        {totals.passage_count}
        <Text style={styles.unit}> 問</Text>
      </Text>
      {describeReadingCaptions(totals, noAssist).map(caption => (
        <Text key={caption} style={styles.faintText}>{caption}</Text>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  faintText: {
    color: THEME_COLORS.fgFaint,
    fontSize: 12,
    marginTop: 2,
  },
  figure: {
    color: THEME_COLORS.fg,
    fontSize: 22,
    fontVariant: ["tabular-nums"],
    fontWeight: "600",
    marginTop: 2,
  },
  header: {
    alignItems: "baseline",
    columnGap: 16,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 4,
  },
  skill: {
    marginTop: 12,
  },
  studyTime: {
    color: THEME_COLORS.fg,
    fontVariant: ["tabular-nums"],
  },
  unit: {
    color: THEME_COLORS.fgMuted,
    fontSize: 13,
    fontWeight: "400",
  },
})
