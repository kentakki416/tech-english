import { LoadingWait } from "@/components/ui/LoadingWait"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

/**
 * 問題一覧を読み込む間に出す骨組み。見出しと説明・ランダムのボタン・絞り込みの札・件数・問題の 6 行の形を灰色で並べ、待ちのルミを出す
 */
export default function PassagesLoading() {
  return (
    <main className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <LoadingStatus />
      <LoadingWait placement="card" position="upper" variant="lumi" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        {/**
          * 説明の文とボタンの箱は読み込み後と同じ幅（1 行の説明の文は 426px、ボタンは 179px）にする。
          * 足した幅が列に入らない 640〜740px では、読み込み後と同じくボタンが次の行に落ちる。
          * 説明の文は 640px 未満で 2 行に折れるので、そこでは列の幅まで縮める
          */}
        <div className="min-w-0">
          <Skeleton className="h-7 w-16" />
          <div className="mt-1 text-sm">
            <div className="flex h-[1lh] items-center">
              <Skeleton className="h-3.5 w-[426px] max-w-full" />
            </div>
            <div className="flex h-[1lh] items-center sm:hidden">
              <Skeleton className="h-3.5 w-40" />
            </div>
          </div>
        </div>
        <Skeleton className="mb-1 h-11 w-[179px]" radius="control" />
      </div>
      <div className="mt-6 space-y-3 border-b border-line pb-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-1.5">
            {[0, 1, 2].map(chip => <Skeleton key={chip} className="h-[26px] w-16" radius="full" />)}
          </div>
          <Skeleton className="ml-auto h-5 w-28" />
        </div>
        <div className="flex gap-1.5 pb-1">
          {[0, 1, 2].map(chip => <Skeleton key={chip} className="h-[26px] w-20" radius="full" />)}
        </div>
      </div>
      <Skeleton className="mt-4 h-4 w-10" />
      <ul className="mt-2 divide-y divide-line">
        {[0, 1, 2, 3, 4, 5].map(row => (
          <li key={row} className="grid gap-x-6 gap-y-2 py-4 md:grid-cols-[minmax(0,1fr)_auto]">
            <div>
              <Skeleton className="h-6 w-3/5" />
              <Skeleton className="mt-1.5 h-4 w-2/5" />
            </div>
            <Skeleton className="h-5 w-64" />
          </li>
        ))}
      </ul>
    </main>
  )
}
