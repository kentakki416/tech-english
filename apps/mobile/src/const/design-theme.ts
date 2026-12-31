// 本番の画面で使うデザイントークン。色は琥珀のテーマのもので、黄緑のテーマの web（`globals.css` の @theme）とは、コードと紙のカードの色のほかは値が違う（mobile の作業を始めるときにそろえる）

export const THEME_COLORS = {
  amber: "#f3b24c",
  amberBright: "#ffca72",
  amberInk: "#2a1c05",
  amberWash: "rgba(243, 178, 76, 0.12)",
  canvas: "#12161f",
  codeComment: "#6d778d",
  codeFn: "#90c6f0",
  codeKeyword: "#d3a8f2",
  codeString: "#a9d5a1",
  correct: "#6fcaa3",
  correctWash: "rgba(111, 202, 163, 0.12)",
  fg: "#dde2ea",
  fgFaint: "#647086",
  fgMuted: "#949db1",
  heat0: "#1d2331",
  heat1: "#3b3122",
  heat2: "#67502a",
  heat3: "#a57a32",
  heat4: "#f3b24c",
  /**
   * 単語帳の紙のカードの文字（墨色）。inkAmber のほかは web の `--color-ink*` と同じ値
   */
  ink: "#2b261f",
  inkAmber: "#94600f",
  inkFaint: "#998c76",
  inkMuted: "#6b6152",
  line: "#29303f",
  lineStrong: "#3a4356",
  /**
   * 単語帳の紙のカード（生成り）。web の `--color-paper*` と同じ値
   */
  paper: "#f2e8d5",
  paperDeep: "#e9dcc3",
  paperEdge: "#d8c9ac",
  raised: "#202736",
  surface: "#181d28",
  wrong: "#f08c8c",
  wrongWash: "rgba(240, 140, 140, 0.12)",
} as const

/**
 * 押せる範囲の最小の大きさ（Apple の HIG の 44pt）。hitSlop は親の View の外では押せないので、見た目が小さい部品も Pressable をこの大きさにし、見た目は内側の View で描く。
 * 広げた分が後ろに並ぶ要素と重なると、重なった所はその要素の側が押されるので、押せる範囲（重なる要素が親の兄弟なら、その親）に zIndex: 1 を付ける
 */
export const MIN_TOUCH_SIZE = 44

export const HEAT_COLORS = [THEME_COLORS.heat0, THEME_COLORS.heat1, THEME_COLORS.heat2, THEME_COLORS.heat3, THEME_COLORS.heat4]

/**
 * 英文（Literata）とコード（IBM Plex Mono）のフォント。日本語の UI は OS の標準書体を使うので、フォントを同梱しない
 */
export const THEME_FONTS = {
  code: "IBMPlexMono_400Regular",
  codeMedium: "IBMPlexMono_500Medium",
  reading: "Literata_400Regular",
  readingSemiBold: "Literata_600SemiBold",
} as const
