import { Literata } from "next/font/google"

/**
 * 問題のプレビューをユーザー画面と同じ書体で表示するため、問題の画面で Literata を読み込む
 */
const literata = Literata({
  display: "swap",
  subsets: ["latin"],
  variable: "--font-literata",
})

/**
 * 問題の画面（/passages の下）を、Literata の書体を CSS 変数（--font-literata）で使える要素で包んで表示する
 */
export default function PassagesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className={literata.variable} lang="ja">{children}</div>
}
