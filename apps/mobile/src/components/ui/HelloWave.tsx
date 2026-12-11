import Animated from "react-native-reanimated"

/**
 * 手を振る絵文字を表示し、4 回揺らす
 */
export function HelloWave() {
  return (
    <Animated.Text
      style={{
        fontSize: 28,
        lineHeight: 32,
        marginTop: -6,
        animationName: {
          "50%": { transform: [{ rotate: "25deg" }] },
        },
        animationIterationCount: 4,
        animationDuration: "300ms",
      }}>
      👋
    </Animated.Text>
  )
}
