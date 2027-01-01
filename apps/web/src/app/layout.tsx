import "./globals.css"

import type { Metadata } from "next"
import { IBM_Plex_Mono, Literata } from "next/font/google"
import localFont from "next/font/local"

import { ScrollToTopOnPathChange } from "@/components/features/navigation/ScrollToTopOnPathChange"
import { EventFlushOnHide } from "@/components/ui/EventFlushOnHide"
import { env } from "@/env"

/**
 * 本文（英文）の書体。使わない画面で読ませないよう preload せず、使う文を組んだ画面でだけ読む
 */
const literata = Literata({
  display: "swap",
  preload: false,
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-literata",
})

/**
 * コードの書体。使わない画面で読ませないよう preload しない
 */
const plexMono = IBM_Plex_Mono({
  display: "swap",
  preload: false,
  subsets: ["latin"],
  variable: "--font-plex-mono",
  weight: ["400", "500"],
})

/**
 * 数字と見出しの英字の書体。Rubik を太さごとに静的にし、ASCII と欧文の約物の字形だけを切り出したファイル（`pnpm font:rubik` で作る）。
 * 本文の書体と帯域を取り合って最初の描画を遅らせないよう preload しない
 */
const rubik = localFont({
  // 日本語だけの文で Rubik のファイルを読まないよう、切り出した字（`RUBIK_SUBSET_TEXT`）の範囲だけに当てる。
  // next/font の設定には式を書けないので値を書き写し、切り出した字と同じかをテストで確かめる
  declarations: [{ prop: "unicode-range", value: "U+0020-007E, U+00B7, U+00D7, U+2013-2014, U+2018-2019, U+201C-201D, U+2022, U+2026, U+2039-203A, U+2212" }],
  display: "swap",
  preload: false,
  src: [
    { path: "../fonts/rubik/rubik-700.woff2", style: "normal", weight: "700" },
    { path: "../fonts/rubik/rubik-800.woff2", style: "normal", weight: "800" },
    { path: "../fonts/rubik/rubik-900.woff2", style: "normal", weight: "900" },
  ],
  variable: "--font-rubik",
})

export const metadata: Metadata = {
  /**
   * OGP の画像などの URL を、web の origin からの絶対 URL にする
   */
  metadataBase: new URL(env.NEXT_PUBLIC_APP_URL),
  title: "tech-english",
}

/**
 * すべての画面に共通の枠。本文・コード・数字の書体を CSS 変数で渡した body の中に画面を表示し、タブが隠れたときに分析イベントを送る購読と、
 * 画面を移ったら上から開く処理を置く
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    // React は頁の切り替えで、html の style に view-transition-name が無いと根（root）の写しを止める。根の写しで頁全体を縮める・寄せる（globals.css）ので、名前を書いて止めさせない
    <html lang="ja" style={{ viewTransitionName: "root" }}>
      <body
        className={`${literata.variable} ${plexMono.variable} ${rubik.variable} app-backdrop min-h-dvh bg-canvas font-ui text-fg antialiased [color-scheme:dark] selection:bg-primary/30`}
      >
        <EventFlushOnHide />
        {/* 画面の中の layout effect（Next.js が # の先へ送るなど）より先に動き、その位置を上へ戻さないよう、画面より前に置く */}
        <ScrollToTopOnPathChange />
        {children}
      </body>
    </html>
  )
}
