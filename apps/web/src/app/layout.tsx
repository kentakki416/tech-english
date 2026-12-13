import "./globals.css"

import type { Metadata } from "next"
import { IBM_Plex_Mono, IBM_Plex_Sans_JP, Literata, Rubik } from "next/font/google"

import { ScrollToTopOnPathChange } from "@/components/features/navigation/ScrollToTopOnPathChange"
import { EventFlushOnHide } from "@/components/ui/EventFlushOnHide"
import { env } from "@/env"

/**
 * 本文（英文）の書体
 */
const literata = Literata({
  display: "swap",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-literata",
})

/**
 * UI の書体。日本語のサブセットは大きいため preload しない
 */
const plexSansJp = IBM_Plex_Sans_JP({
  display: "swap",
  preload: false,
  variable: "--font-plex-sans-jp",
  weight: ["400", "500", "600", "700"],
})

/**
 * コードの書体
 */
const plexMono = IBM_Plex_Mono({
  display: "swap",
  subsets: ["latin"],
  variable: "--font-plex-mono",
  weight: ["400", "500"],
})

/**
 * 数字と見出しの英字の書体。本文の書体と帯域を取り合って最初の描画を遅らせないよう preload しない
 */
const rubik = Rubik({
  display: "swap",
  preload: false,
  subsets: ["latin"],
  variable: "--font-rubik",
  weight: ["700", "800", "900"],
})

export const metadata: Metadata = {
  /**
   * OGP の画像などの URL を、web の origin からの絶対 URL にする
   */
  metadataBase: new URL(env.NEXT_PUBLIC_APP_URL),
  title: "tech-english",
}

/**
 * 全部の頁の共通の枠。本文・UI・コード・数字の書体を CSS 変数で渡した body の中に頁を表示し、タブが隠れたときに分析イベントを送る購読と、
 * 頁を移ったら上から開く処理を置く
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ja">
      <body
        className={`${literata.variable} ${plexSansJp.variable} ${plexMono.variable} ${rubik.variable} app-backdrop min-h-dvh bg-canvas font-ui text-fg antialiased [color-scheme:dark] selection:bg-primary/30`}
      >
        <EventFlushOnHide />
        {/**
          * 頁の中の layout effect（Next.js が # の先へ送るなど）より先に動き、その位置を上へ戻さないよう、頁より前に置く
          */}
        <ScrollToTopOnPathChange />
        {children}
      </body>
    </html>
  )
}
