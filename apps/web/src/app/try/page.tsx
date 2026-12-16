import type { Metadata } from "next"
import { connection } from "next/server"

import { GuestShell } from "@/components/features/navigation/GuestShell"
import { TrialScreen } from "@/components/features/trial/TrialScreen"
import { ButtonLink } from "@/components/ui/Button"
import { trialApi } from "@/features/trial/trial.api"
import { getAccessToken } from "@/libs/auth"

export const metadata: Metadata = {
  alternates: { canonical: "/try" },
  description: "公式ドキュメントの英文を 1 問、ログインせずに読んで解けます。",
  title: { absolute: "ログインせずに 1 問試す｜tech-english" },
}

/**
 * ログインせずに 1 問試す頁。ロゴとログインへのリンク（ログインしている人にはホームへのリンク）、今日試せる問題を解く画面（試せる問題が無ければその旨とログインへのリンク）、法務のフッターを表示する
 */
export default async function TryPage() {
  /**
   * 試せる問題は日付で替わるので、ビルドのときに描かず、リクエストごとに描く
   */
  await connection()
  const trial = await trialApi.getPassage()
  const isSignedIn = (await getAccessToken()) !== null

  /**
   * ログインしている人が開いても同じ問題を出すので、ログインの後にこの頁へは戻さない
   */
  return (
    <GuestShell isSignedIn={isSignedIn} signInHref="/sign-in">
      <main className="mx-auto w-full max-w-3xl px-4 pt-4 pb-16 sm:px-6 sm:pt-8">
        {trial ? (
          <TrialScreen trial={trial} />
        ) : (
          <>
            <h1 className="text-xl font-bold text-fg">いま試せる問題がありません</h1>
            <p className="mt-2 text-sm leading-relaxed text-fg-muted">ログインすると、公開中の問題をすべて解けます。</p>
            <ButtonLink className="mt-6" href="/sign-in" size="md">ログインの頁へ</ButtonLink>
          </>
        )}
      </main>
    </GuestShell>
  )
}
