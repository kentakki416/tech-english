import type { Metadata } from "next"
import Link from "next/link"
import { connection } from "next/server"

import { LegalFooter } from "@/components/features/legal/LegalFooter"
import { TrialScreen } from "@/components/features/trial/TrialScreen"
import { buildButtonClassName } from "@/components/ui/button-class-name"
import { Wordmark } from "@/components/ui/Wordmark"
import { trialApi } from "@/features/trial/trial.api"

export const metadata: Metadata = {
  alternates: { canonical: "/try" },
  description: "公式ドキュメントの英文を 1 問、ログインせずに読んで解けます。",
  title: { absolute: "ログインせずに 1 問試す｜tech-english" },
}

/**
 * ログインせずに 1 問試す頁。ロゴとログインへのリンク、今日試せる問題を解く画面（試せる問題が無ければその旨とログインへのリンク）、法務のフッターを表示する
 */
export default async function TryPage() {
  /**
   * 試せる問題は日付で替わるので、ビルドのときに描かず、リクエストごとに描く（api の応答は trialApi が Next のデータキャッシュに置く）
   */
  await connection()
  const trial = await trialApi.getPassage()

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between px-4 sm:h-16 sm:px-6">
        <Wordmark href="/sign-in" />
        <Link className={buildButtonClassName({ size: "sm", variant: "secondary" })} href="/sign-in">ログイン</Link>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4 pb-16 sm:px-6 sm:pt-8">
        {trial ? (
          <TrialScreen trial={trial} />
        ) : (
          <>
            <h1 className="text-xl font-bold text-fg">いま試せる問題がありません</h1>
            <p className="mt-2 text-sm leading-relaxed text-fg-muted">ログインすると、公開中の問題をすべて解けます。</p>
            <Link className={`${buildButtonClassName({ size: "md" })} mt-6`} href="/sign-in">ログインの頁へ</Link>
          </>
        )}
      </main>
      <LegalFooter />
    </div>
  )
}
