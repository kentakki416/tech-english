import { LoadingWait } from "@/components/ui/LoadingWait"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

/**
 * 文字の 1 行の骨組み。行の箱（boxClassName）の中に、灰色の棒（className）を縦の中央に置いて表示する
 */
function SkeletonLine({ boxClassName, className }: { boxClassName: string, className: string }) {
  /**
   * 行の箱の高さは読み込み後の文字の行の高さと同じにし、読み込んだときに下の段がずれないようにする
   */
  return (
    <div className={`flex items-center ${boxClassName}`}>
      <Skeleton className={className} />
    </div>
  )
}

/**
 * 文法の目次の章のカード 1 枚の骨組み（番号・題・説明・札・進み具合の形）を灰色で表示する
 */
function GrammarChapterCardSkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface">
      <div className="flex h-24 items-end bg-raised px-5 pb-3">
        <Skeleton className="h-10 w-8" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <SkeletonLine boxClassName="h-4" className="h-3 w-12" />
        <SkeletonLine boxClassName="mt-1 h-[23px]" className="h-4 w-32" />
        <div className="mt-2 flex h-[46px] flex-col justify-around">
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-3/4" />
        </div>
        <div className="mt-3 flex gap-2">
          <Skeleton className="h-6 w-14" radius="full" />
          <Skeleton className="h-6 w-24" radius="full" />
        </div>
        <SkeletonLine boxClassName="mt-3 h-4" className="h-3 w-28" />
        <SkeletonLine boxClassName="mt-1 h-4" className="h-3 w-36" />
        <div className="mt-auto pt-4">
          <SkeletonLine boxClassName="h-4" className="h-2 w-full" />
          <Skeleton className="mt-3 h-6 w-16" radius="full" />
        </div>
      </div>
    </div>
  )
}

/**
 * 文法の目次を読み込む間に出す骨組み。見出しと説明、「続きから」のカード、絞り込み、部の見出しと章のカード 6 枚の形を灰色で並べ、待ちのルミを出す
 */
export default function GrammarChaptersLoading() {
  return (
    <main className="relative mx-auto max-w-[1120px] px-4 py-8 sm:px-6 sm:py-10">
      <LoadingStatus />
      <LoadingWait placement="card" position="upper" variant="lumi" />
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="text-[28px] leading-[1.3] font-bold text-fg">文法</h1>
        <Skeleton className="h-3.5 w-24" />
      </div>
      <p className="mt-1 text-[15px] text-fg-muted">技術文書を読むための文法を、章ごとに読んで確かめる</p>
      {/**
        * 「続きから」は、開く回数の多い始めた人の形（小見出し・節の名前・種類と分の 3 行）に合わせる
        */}
      <div className="mt-6 flex flex-col gap-4 rounded-card border border-line bg-surface p-5 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <SkeletonLine boxClassName="h-4" className="h-3 w-12" />
          <SkeletonLine boxClassName="mt-1 h-[23px]" className="h-4 w-56 max-w-full" />
          <SkeletonLine boxClassName="mt-1.5 h-5" className="h-3.5 w-32" />
        </div>
        <Skeleton className="mb-[5px] h-11 w-full sm:w-[132px]" radius="control" />
      </div>
      <div className="mt-6 flex items-center gap-4 sm:mt-8">
        <Skeleton className="h-10 w-[272px] max-w-full" radius="control" />
        <Skeleton className="h-4 w-10" />
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex h-14 flex-col justify-around sm:h-7">
          <Skeleton className="h-5 w-72 max-w-full" />
          <Skeleton className="h-5 w-40 sm:hidden" />
        </div>
        <Skeleton className="h-6 w-14" radius="full" />
      </div>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map(card => <li key={card}><GrammarChapterCardSkeleton /></li>)}
      </ul>
    </main>
  )
}
