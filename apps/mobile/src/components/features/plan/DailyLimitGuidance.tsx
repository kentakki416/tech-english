import { Image } from "expo-image"
import { useRouter } from "expo-router"
import { useEffect, useRef } from "react"
import { AccessibilityInfo, Platform, StyleSheet, Text, View } from "react-native"

import { ExternalLinkText } from "@/components/features/attempt/ExternalLinkText"
import { appStyles } from "@/components/ui/app-styles"
import { PrimaryButton } from "@/components/ui/PrimaryButton"
import { SecondaryButton } from "@/components/ui/SecondaryButton"
import { MIN_TOUCH_SIZE, THEME_COLORS } from "@/const/design-theme"
import { buildDailyLimitGuidanceText, DAILY_LIMIT_PLAN_PAGE_URL } from "@/features/plan/daily-limit-guidance"
import { canShowProPurchaseGuidance } from "@/features/plan/pro-purchase-guidance"

/**
 * web の apps/web/public/characters/lumi/lumi-encourage.svg（励ますルミの静止画）を写したもの
 */
const LUMI_ENCOURAGE_IMAGE = require("../../../../assets/images/lumi-encourage.svg")

const LUMI_SIZE = 112

/**
 * 開始確認で Free の 1 日の上限（limit 問）に当たったときの案内。励ますルミと、明日また解けること、無料でできる復習（解いた問題・単語帳）、Pro の案内（web 表示だけ）の順に出す。
 * 復習の 2 つは開始確認を閉じてその画面へ移り、Pro は web のプランの画面を OS のブラウザで開く。shouldMoveFocus なら、出たときに読み上げの位置を見出しへ移す
 */
export function DailyLimitGuidance({ limit, shouldMoveFocus }: { limit: number, shouldMoveFocus: boolean }) {
  const router = useRouter()
  const { heading, message } = buildDailyLimitGuidanceText(limit)
  const headingRef = useRef<Text>(null)

  /**
   * react-native-web には sendAccessibilityEvent が無いので、iOS / Android だけ
   */
  useEffect(() => {
    if (shouldMoveFocus && Platform.OS !== "web" && headingRef.current) AccessibilityInfo.sendAccessibilityEvent(headingRef.current, "focus")
  }, [shouldMoveFocus])

  return (
    <View style={styles.guidance}>
      <Image accessibilityLabel="手を握って励ますルミ" accessible contentFit="contain" source={LUMI_ENCOURAGE_IMAGE} style={styles.lumi} />
      <Text ref={headingRef} accessibilityRole="header" style={styles.heading}>{heading}</Text>
      <Text style={styles.message}>{message}</Text>
      <View style={styles.actions}>
        {/**
          * 学習履歴の戻るは「マイページ」なので、マイページのタブに移してから学習履歴を積む
          */}
        <PrimaryButton
          label="解いた問題を復習する"
          onPress={() => {
            router.dismissTo("/")
            router.push("/history")
          }}
        />
        <SecondaryButton label="単語帳で復習する" onPress={() => router.dismissTo("/vocabulary")} />
      </View>
      {canShowProPurchaseGuidance(Platform.OS) && (
        <>
          <View style={[appStyles.divider, styles.divider]} />
          <Text style={styles.proText}>Pro なら 1 日に何問でも解けます</Text>
          <ExternalLinkText style={styles.proLink} url={DAILY_LIMIT_PLAN_PAGE_URL}>Pro プランを見る</ExternalLinkText>
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  actions: {
    alignSelf: "stretch",
    gap: 12,
    marginTop: 24,
  },
  divider: {
    alignSelf: "stretch",
    marginTop: 24,
  },
  guidance: {
    alignItems: "center",
    marginTop: 24,
  },
  heading: {
    color: THEME_COLORS.fg,
    fontSize: 18,
    fontWeight: "600",
    marginTop: 16,
    textAlign: "center",
  },
  lumi: {
    height: LUMI_SIZE,
    width: LUMI_SIZE,
  },
  message: {
    color: THEME_COLORS.fgMuted,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 8,
    textAlign: "center",
  },
  /**
   * 文字は 1 行の高さだけなので、上下の余白で押せる範囲を MIN_TOUCH_SIZE にする
   */
  proLink: {
    color: THEME_COLORS.amber,
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
    paddingVertical: (MIN_TOUCH_SIZE - 20) / 2,
  },
  proText: {
    color: THEME_COLORS.fgMuted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 20,
    textAlign: "center",
  },
})
