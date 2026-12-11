import type { Metadata } from "next"
import Link from "next/link"

import { DeleteAccountForm } from "@/components/features/user/DeleteAccountForm"

import { deleteAccountAction } from "./actions"

export const metadata: Metadata = {
  title: "アカウントを削除",
}

/**
 * アカウントの削除の頁。設定に戻るリンクと、確認の文言を入れて削除するフォームを表示する。フォームを送ると deleteAccountAction を呼ぶ
 */
export default function DeleteAccountPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <Link className="text-sm text-fg-muted hover:text-fg" href="/settings">設定に戻る</Link>
      <DeleteAccountForm action={deleteAccountAction} />
    </main>
  )
}
