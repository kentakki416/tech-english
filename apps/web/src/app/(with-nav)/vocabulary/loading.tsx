import { LoadingWait } from "@/components/ui/LoadingWait"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

/**
 * 単語帳のトップの数 1 つ（項目名と枚数）の骨組みを灰色で表示する
 */
function CountStatSkeleton() {
  return (
    <div>
      <Skeleton className="h-4 w-14" />
      <Skeleton className="mt-1 h-8 w-12" />
    </div>
  )
}

/**
 * 単語帳のトップを読み込む間に出す骨組み。見出しと説明、今日の分（数 2 つ・はじめるボタン・注記）とカードの束、
 * 復習中と定着した単語の数・単語の一覧へのリンク・復習の間隔の形を灰色で並べ、待ちのルミを出す
 */
export default function VocabularyLoading() {
  return (
    <main className="relative mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <LoadingStatus />
      <LoadingWait placement="card" position="upper" variant="lumi" />
      <Skeleton className="h-7 w-20" />
      <Skeleton className="mt-1 h-5 w-80 max-w-full" />
      <div className="mt-8 grid items-center gap-8 rounded-xl border border-line bg-surface px-6 py-7 sm:grid-cols-[minmax(0,1fr)_minmax(0,320px)] sm:px-8">
        <div className="@container">
          <Skeleton className="h-5 w-16" />
          <div className="mt-3 flex gap-8">
            <CountStatSkeleton />
            <CountStatSkeleton />
          </div>
          <div className="mt-6 pb-1">
            <Skeleton className="h-11 w-44" radius="control" />
          </div>
          {/**
            * 読み込み後の注記の文（1 行にすると幅 338px）は、列の幅で 1〜4 行に折れる。列は右のカードに対して上下の真ん中に置かれるので、
            * 行の数が読み込み後と違うと、見出しとボタンが行の差の半分だけずれる。列の幅で行の数を合わせる
            */}
          <Skeleton className="mt-3 h-16 w-full @min-[116px]:h-12 @min-[172px]:h-8 @min-[338px]:h-4" />
        </div>
        <div className="mx-auto w-full max-w-[260px] pt-2 pb-7 sm:max-w-[320px]">
          <Skeleton className="h-[164px] w-full sm:h-[200px]" radius="card" />
        </div>
      </div>
      <div className="mt-8 grid gap-6 border-t border-line pt-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-12">
        <div>
          <div className="flex gap-8">
            <CountStatSkeleton />
            <CountStatSkeleton />
          </div>
          <div className="mt-1 flex h-11 items-center">
            <Skeleton className="h-4 w-28" />
          </div>
        </div>
        <div>
          <Skeleton className="h-4 w-20" />
          <Skeleton className="mt-2 h-5 w-full" />
          <Skeleton className="mt-1 h-4 w-72 max-w-full" />
        </div>
      </div>
    </main>
  )
}
