import "./globals.css"

import type { Metadata } from "next"
import { IBM_Plex_Mono, IBM_Plex_Sans_JP, Literata, Rubik } from "next/font/google"

import { ScrollToTopOnPathChange } from "@/components/features/navigation/ScrollToTopOnPathChange"
import { CharacterMotionProvider } from "@/components/ui/character-motion"
import { EventFlushOnHide } from "@/components/ui/EventFlushOnHide"
import { readIsCharacterMotionStopped } from "@/features/character-motion/character-motion-cookie"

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
  title: "tech-english",
}

/**
 * 全部の頁の共通の枠。本文・UI・コード・数字の書体を CSS 変数で渡した body の中に頁を表示し、タブが隠れたときに分析イベントを送る購読と、
 * 頁を移ったら上から開く処理を置く。設定の「キャラクターの動きを止める」を cookie から読み、中の頁のルミに渡す
 */
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  /**
   * 最初の描画から静止画にするため、ブラウザで読み直さずにサーバーで読む
   */
  const isCharacterMotionStopped = await readIsCharacterMotionStopped()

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
        <CharacterMotionProvider isStopped={isCharacterMotionStopped}>{children}</CharacterMotionProvider>
      </body>
    </html>
  )
}
