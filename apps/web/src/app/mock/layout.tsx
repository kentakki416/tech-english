import type { Metadata } from "next"
import { IBM_Plex_Mono, IBM_Plex_Sans_JP, Literata } from "next/font/google"

const literata = Literata({
  display: "swap",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-literata",
})

const plexSansJp = IBM_Plex_Sans_JP({
  display: "swap",
  preload: false,
  variable: "--font-plex-sans-jp",
  weight: ["400", "500", "600", "700"],
})

const plexMono = IBM_Plex_Mono({
  display: "swap",
  subsets: ["latin"],
  variable: "--font-plex-mono",
  weight: ["400", "500"],
})

export const metadata: Metadata = {
  description: "tech-english のデザインモック",
  title: "tech-english モック",
}

/**
 * モックの画面の共通の枠。本文・UI・コードの書体と暗い背景を当てた div の中に頁を表示する
 */
export default function MockLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  /**
   * ルートレイアウトの Geist / ライトテーマの影響を受けないよう、ここでフォントと背景を当てる
   */
  return (
    <div
      className={`${literata.variable} ${plexSansJp.variable} ${plexMono.variable} app-backdrop min-h-dvh bg-canvas font-ui text-fg antialiased [color-scheme:dark] selection:bg-primary/30`}
      lang="ja"
    >
      {children}
    </div>
  )
}
