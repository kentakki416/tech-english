import { Colors } from "@/const/theme"
import { useColorScheme } from "@/hooks/use-color-scheme"

/**
 * 端末のライト / ダークの設定に合う色を返す。props にその設定の色があればそれを、無ければテーマ（Colors）の colorName の色を返す
 */
export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof typeof Colors.light & keyof typeof Colors.dark
) {
  const colorScheme = useColorScheme() ?? "light"
  const colorFromProps = props[colorScheme]

  if (colorFromProps) {
    return colorFromProps
  } else {
    return Colors[colorScheme][colorName]
  }
}
