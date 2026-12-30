import MaterialIcons from "@expo/vector-icons/MaterialIcons"
import { SymbolViewProps,SymbolWeight } from "expo-symbols"
import { ComponentProps } from "react"
import { OpaqueColorValue, type StyleProp, type TextStyle } from "react-native"

type IconMapping = Record<SymbolViewProps["name"], ComponentProps<typeof MaterialIcons>["name"]>
type IconSymbolName = keyof typeof MAPPING

/**
 * SF Symbols の名前と、Android と web で代わりに出す Material Icons の名前の対応。
 * 名前は Material Icons を https://icons.expo.fyi で、SF Symbols を Apple の SF Symbols のアプリで探す
 */
const MAPPING = {
  "house.fill": "home",
  "paperplane.fill": "send",
  "chevron.left.forwardslash.chevron.right": "code",
  "chevron.right": "chevron-right",
} as IconMapping

/**
 * SF Symbols の名前で指定したアイコンを、MAPPING で対応づけた Material Icons で表示する（Android・web 用）。weight は使わない
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  return <MaterialIcons color={color} name={MAPPING[name]} size={size} style={style} />
}
