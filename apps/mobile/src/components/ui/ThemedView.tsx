import { View, type ViewProps } from "react-native"

import { useThemeColor } from "@/hooks/use-theme-color"

export type ThemedViewProps = ViewProps & {
  lightColor?: string;
  darkColor?: string;
}

/**
 * View を、今のテーマ（ライト・ダーク）の背景色で塗って表示する。lightColor・darkColor を渡すと今のテーマの側の色で塗る
 */
export function ThemedView({ style, lightColor, darkColor, ...otherProps }: ThemedViewProps) {
  const backgroundColor = useThemeColor({ light: lightColor, dark: darkColor }, "background")

  return <View style={[{ backgroundColor }, style]} {...otherProps} />
}
