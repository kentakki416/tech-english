import { LoadingWait } from "@/components/ui/LoadingWait"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

/**
 * 見出し語の読み込み後の幅を、行ごとに少しずつ変えて並べる
 */
const LEMMA_WIDTH_CLASSES = ["w-24", "w-32", "w-20", "w-28", "w-36", "w-24", "w-28", "w-20"]

/**
 * 単語の一覧を読み込む間に出す骨組み。パンくず・見出しと説明・単語を探す欄・区分のタブ 3 つ・単語の 8 行（見出し語・意味・段階）の形を灰色で並べ、待ちのルミを出す
 */
export default function VocabularyWordsLoading() {
  return (
    <main className="relative mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <LoadingStatus />
      <LoadingWait placement="card" position="upper" variant="lumi" />
      <div className="flex h-5 items-center">
        <Skeleton className="h-3.5 w-36" />
      </div>
      <Skeleton className="mt-3 h-7 w-28" />
      <div className="mt-1 flex h-5 items-center">
        <Skeleton className="h-3.5 w-64 max-w-full" />
      </div>
      {/**
        * 探すボタンの厚み（下の 5px）の分を下に取る
        */}
      <div className="mt-5 flex gap-2 pb-[5px]">
        <Skeleton className="h-11 flex-1" />
        <Skeleton className="h-11 w-[70px]" radius="control" />
      </div>
      <div className="mt-6 flex border-b border-line">
        {[0, 1, 2].map(tab => (
          <div key={tab} className="flex h-12 flex-1 items-center justify-center px-2.5 sm:flex-none sm:px-5">
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
      <ul className="mt-4 divide-y divide-line overflow-hidden rounded-card border border-line bg-surface shadow-card">
        {LEMMA_WIDTH_CLASSES.map((widthClass, row) => (
          <li key={row} className="flex items-center gap-3 px-4 py-3 sm:px-5">
            <div className="min-w-0 flex-1">
              <div className="flex h-[25.5px] items-center">
                <Skeleton className={`h-4 ${widthClass}`} />
              </div>
              <div className="mt-0.5 flex h-5 items-center">
                <Skeleton className="h-3.5 w-48 max-w-full" />
              </div>
            </div>
            <Skeleton className="h-4 w-[95px]" />
            <span className="w-4" />
          </li>
        ))}
      </ul>
    </main>
  )
}
