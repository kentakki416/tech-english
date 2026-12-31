import { LoadingWait } from "@/components/ui/LoadingWait"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

/**
 * 進捗を読み込む間に出す骨組み。見出し・予定を決めるカード・学習カレンダー・設問の種類別の正答率・連続日数と節目のバッジの棚と目標のパネルの形を灰色で並べ、待ちのルミを出す
 */
export default function ProgressLoading() {
  return (
    <main className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <LoadingStatus />
      <LoadingWait placement="card" position="upper" variant="lumi" />
      <Skeleton className="h-7 w-16" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-10">
          {/*
            * 学習カレンダーの上には、今週の予定と実績か予定を決めるカードのどちらかが必ず出るので、一番多い形の予定を決めるカードの場所を取る。
            * カードの文は列の幅で折れる行の数が変わるので、高さを列の幅に合わせる
            */}
          <div className="@container">
            <Skeleton className="h-61 w-full @xs:h-56 @sm:h-45 @lg:h-40" radius="card" />
          </div>
          {/*
            * 学習カレンダーは最初に出す今月の表示の形にする。日のマスは本物と同じ 7 列・縦横の比・高さの下限で並べ、幅が変わっても高さがそろうようにする。
            * 週の数は月で 4〜6 に変わるので、多くの月と同じ 5 週にする。凡例は列の幅で 1〜3 行に折れる
            */}
          <div className="@container">
            <div className="flex h-10 items-center justify-between">
              <Skeleton className="h-6 w-28" />
              <Skeleton className="h-10 w-28" radius="control" />
            </div>
            <Skeleton className="mt-4 h-7 w-28" />
            {/* 上の間は、本物の月の送りと日のマスの間にある曜日の行（17px）とその上下の間を合わせた分 */}
            <div className="mt-[31px] grid grid-cols-7 gap-0.5 sm:gap-1.5">
              {Array.from({ length: 35 }, (_, index) => <Skeleton key={index} className="aspect-square min-h-11 w-full sm:aspect-[4/3]" />)}
            </div>
            <Skeleton className="mt-3 h-[54px] w-full @xs:h-[37px] @lg:h-[17px]" />
            <div className="mt-5 border-t border-line pt-4">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="mt-2 h-5 w-48" />
            </div>
          </div>
          <div className="border-t border-line pt-8">
            <Skeleton className="h-44 w-full" radius="xl" />
          </div>
        </div>
        <div className="order-first divide-y divide-line self-start rounded-xl border border-line bg-surface lg:order-none">
          <div className="h-[157px] p-5">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="mt-2 h-9 w-20" />
            <Skeleton className="mt-3 h-6 w-full" />
          </div>
          <div className="h-[173px] p-5">
            <Skeleton className="h-5 w-24" />
            <div className="mt-4 grid grid-cols-4 justify-items-center gap-1.5">
              {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="size-15" radius="full" />)}
            </div>
          </div>
          <div className="h-[122px] p-5">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-2/3" />
          </div>
          <div className="h-[131px] p-5">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-2/3" />
          </div>
        </div>
      </div>
    </main>
  )
}
