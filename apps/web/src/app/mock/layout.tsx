import type { Metadata } from "next"
import { IBM_Plex_Mono, Literata } from "next/font/google"

const literata = Literata({
  display: "swap",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-literata",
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
 * モックの画面の共通の枠。本文・UI・コードの書体と暗い背景を当てた div の中に画面を表示する
 */
export default function MockLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div
      className={`${literata.variable} ${plexMono.variable} app-backdrop min-h-dvh bg-canvas font-ui text-fg antialiased [color-scheme:dark] selection:bg-primary/30`}
      lang="ja"
    >
      {children}
    </div>
  )
}
