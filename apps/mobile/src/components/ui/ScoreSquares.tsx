import { useEffect, useRef } from "react"
import { Animated, View } from "react-native"

import { THEME_COLORS } from "@/const/design-theme"

/**
 * 1 問の結果を小さな四角で表示する。正解・不正解・未挑戦（null）で色を変え、isAnimated のときは delay ミリ秒待ってから弾むように現れる
 */
function ScoreSquare({ delay, isAnimated, result, size }: { delay: number, isAnimated: boolean, result: boolean | null, size: number }) {
  const appearProgress = useRef(new Animated.Value(isAnimated ? 0 : 1)).current

  useEffect(() => {
    if (!isAnimated) return
    Animated.sequence([
      Animated.delay(delay),
      Animated.spring(appearProgress, { friction: 5, tension: 120, toValue: 1, useNativeDriver: true }),
    ]).start()
  }, [delay, isAnimated, appearProgress])

  return (
    <Animated.View
      accessibilityLabel={result === null ? "未挑戦" : result ? "正解" : "不正解"}
      style={{
        backgroundColor: result === null ? THEME_COLORS.heat0 : result ? THEME_COLORS.correct : THEME_COLORS.wrongWash,
        borderColor: result === false ? THEME_COLORS.wrong : "transparent",
        borderRadius: size > 20 ? 6 : 2,
        borderWidth: result === false ? 1 : 0,
        height: size,
        opacity: appearProgress,
        transform: [{ scale: appearProgress.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
        width: size,
      }}
    />
  )
}

/**
 * 問題ごとの結果（results）を四角の列で表示する。isAnimated のときは、左の四角から 140 ミリ秒ずつ遅らせて現す
 */
export function ScoreSquares({ isAnimated = false, results, size = 10 }: { isAnimated?: boolean, results: (boolean | null)[], size?: number }) {
  return (
    <View style={{ flexDirection: "row", gap: size > 20 ? 8 : 4 }}>
      {results.map((result, index) => (
        <ScoreSquare key={index} delay={180 + index * 140} isAnimated={isAnimated} result={result} size={size} />
      ))}
    </View>
  )
}
