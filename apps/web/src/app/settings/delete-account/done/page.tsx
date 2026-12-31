import type { Metadata } from "next"

import { ButtonLink } from "@/components/ui/Button"

export const metadata: Metadata = {
  title: "アカウントを削除しました",
}

/**
 * アカウントの削除の完了の画面。削除したことと GitHub 側の連携の解除のしかた、ログイン画面へのリンクを表示する
 */
export default function DeleteAccountDonePage() {
  // cookie を消した後に開くので、データを取得せずナビも出さない
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mt-8 rounded-xl border border-line bg-surface p-6 sm:p-8">
        <h1 className="text-xl font-semibold text-fg">アカウントを削除しました</h1>
        <p className="mt-3 text-sm leading-relaxed text-fg-muted">
          学習の記録を含むすべてのデータを削除しました。同じ GitHub アカウントで再びログインすると、新しいアカウントとして始まります。
        </p>
        <p className="mt-3 text-sm leading-relaxed text-fg-muted">
          GitHub 側の連携は、GitHub の Settings → Applications から解除できます。
        </p>
        <ButtonLink className="mt-6" href="/sign-in" variant="secondary">ログイン画面へ</ButtonLink>
      </div>
    </main>
  )
}
