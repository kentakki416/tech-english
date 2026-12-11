"use client"

import { useState } from "react"

import { Button } from "@/components/ui/Button"
import { LoadingWait } from "@/components/ui/LoadingWait"
import { Skeleton } from "@/components/ui/Skeleton"

/**
 * 骨組みの見本の箱（灰色の行 3 本とボタン）に、children（待ちの表示）を重ねて表示する
 */
function SkeletonBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex h-72 flex-col gap-3 rounded-xl border border-line bg-surface p-6">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="mt-auto h-11 w-44" radius="control" />
      {children}
    </div>
  )
}

/**
 * 読み込み中の待ちの見本。ルミ（札で重ねる・ルミの場所）・明かりの点・送信中のボタンを並べ、「最初から」ボタンで待ちの表示を最初から流し直す
 */
export function LoadingWaitPreview() {
  const [round, setRound] = useState(0)

  return (
    <>
      <Button className="mt-4" variant="secondary" onClick={() => setRound(current => current + 1)}>最初から</Button>
      <div key={round} className="mt-6 grid gap-6 md:grid-cols-3">
        <section>
          <h2 className="mb-2 text-sm font-semibold text-fg">ルミ（札で重ねる）</h2>
          <SkeletonBox>
            <LoadingWait placement="card" variant="lumi" />
          </SkeletonBox>
        </section>
        <section>
          <h2 className="mb-2 text-sm font-semibold text-fg">ルミ（ルミの場所）</h2>
          <div className="relative flex h-72 flex-col items-center justify-center gap-4 rounded-xl border border-line bg-surface">
            <div className="loading-wait-yield flex flex-col items-center gap-4">
              <Skeleton className="size-24" radius="full" />
              <Skeleton className="h-5 w-56" />
            </div>
            <LoadingWait placement="spot" variant="lumi" />
          </div>
        </section>
        <section>
          <h2 className="mb-2 text-sm font-semibold text-fg">明かりの点（キャラクターを出さない画面）</h2>
          <SkeletonBox>
            <LoadingWait placement="card" variant="lights" />
          </SkeletonBox>
        </section>
        <section className="md:col-span-3">
          <h2 className="mb-2 text-sm font-semibold text-fg">送信中のボタン</h2>
          <div className="flex flex-wrap items-start gap-4">
            <Button isBusy size="lg">開始しています…</Button>
            <Button isBusy variant="secondary">保存しています…</Button>
          </div>
        </section>
      </div>
    </>
  )
}
