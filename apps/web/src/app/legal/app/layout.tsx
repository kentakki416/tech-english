import type { Metadata } from "next"

/**
 * アプリの中から開く版で、検索から来る人に見せる画面ではないので、検索エンジンに載せない
 */
export const metadata: Metadata = { robots: { index: false } }

/**
 * mobile のアプリの中のブラウザで開く法務の画面の枠。本文だけを出し、ロゴ・「ログイン」のヘッダーと法務のフッターを出さない
 */
export default function AppLegalLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // ログインから web のプランの画面（申し込み）へ進めると、アプリの外の申し込みへ誘う導線になる（App Store・Google Play の決まり）ので、ほかの画面へ移るリンクを置かない
  return <>{children}</>
}
