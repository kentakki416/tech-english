import { ViewTransition } from "react"

/**
 * ホームの枠。ホームへ移ったときに頁の切り替えの動き（View Transitions）を始める。「ボードに戻る」で移ったときは、ボードが手前から寄ってくる（動きは globals.css）
 */
export default function HomeLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // 読み込み中の骨組み（loading.tsx）と中身を外から包み、骨組みが挟まっても切り替えの動きを 1 回にする。
  // 中身は名前で写さず（default="none"）、頁全体は根の写しで動かす
  return <ViewTransition default="none">{children}</ViewTransition>
}
