import { Literata } from "next/font/google"

/**
 * 問題のプレビューをユーザー画面と同じ書体で表示するため、モックの画面で Literata を読み込む
 */
const literata = Literata({
  display: "swap",
  subsets: ["latin"],
  variable: "--font-literata",
})

/**
 * モックの画面（/mock の下）を、Literata の書体を CSS 変数（--font-literata）で使える要素で包んで表示する
 */
export default function MockLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className={literata.variable} lang="ja">{children}</div>
}
