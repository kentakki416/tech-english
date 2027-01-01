import { ViewTransition } from "react"

/**
 * ホームの枠。ホームとの行き来で、頁の切り替えの動き（View Transitions）を始める
 */
export default function HomeLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // 読み込み中の骨組み（loading.tsx）と中身を外から包み、骨組みが挟まっても切り替えの動きを 1 回にする
  return <ViewTransition default="none">{children}</ViewTransition>
}
