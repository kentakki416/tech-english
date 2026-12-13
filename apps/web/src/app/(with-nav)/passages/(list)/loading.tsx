import {
  PASSAGE_ROW_LAYOUT_CLASS,
  PASSAGE_TABLE_FRAME_CLASS,
  PASSAGE_TABLE_ROWS_CLASS,
  PassageListColumnHeader,
} from "@/components/features/passage/PassageListRow"
import { LoadingWait } from "@/components/ui/LoadingWait"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

/**
 * 難易度の札（Easy・Normal・Hard）の読み込み後の幅
 */
const DIFFICULTY_CHIP_WIDTH_CLASSES = ["w-[52px]", "w-[68px]", "w-[54px]"]

/**
 * 問題一覧を読み込む間に出す骨組み。見出しと説明・おすすめの 1 問のボタン・絞り込みの札・件数と並べ替え・問題の 6 行の形を灰色で並べ、待ちのルミを出す。
 * 読み込む間は法務のフッターを隠す
 */
export default function PassagesLoading() {
  return (
    <main data-hides-legal-footer className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <LoadingStatus />
      <LoadingWait placement="card" position="upper" variant="lumi" />
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        {/**
          * 説明の文とボタンの箱は読み込み後と同じ幅（1 行の説明の文は 426px、ボタンは 149px）にする。
          * 足した幅が列に入らない 640〜718px では、読み込み後と同じくボタンが次の行に落ちる。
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
        <Skeleton className="mb-1 h-11 w-[149px]" radius="control" />
      </div>
      <div className="mt-6 space-y-4 border-b border-line pb-5">
        <div className="flex items-center gap-3">
          <div className="flex gap-2">
            {DIFFICULTY_CHIP_WIDTH_CLASSES.map(widthClass => <Skeleton key={widthClass} className={`h-8 ${widthClass}`} radius="full" />)}
          </div>
          <span aria-hidden className="h-5 w-px bg-line-strong" />
          <Skeleton className="h-8 w-[86px]" radius="full" />
        </div>
        <div className="flex gap-2">
          {[0, 1, 2].map(chip => <Skeleton key={chip} className="h-8 w-20" radius="full" />)}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex h-5 items-center">
          <Skeleton className="h-3.5 w-10" />
        </div>
        <Skeleton className="h-10 w-[295px]" radius="control" />
      </div>
      <div className={PASSAGE_TABLE_FRAME_CLASS}>
        <PassageListColumnHeader />
        <ul className={PASSAGE_TABLE_ROWS_CLASS}>
          {[0, 1, 2, 3, 4, 5].map(row => (
            <li key={row}>
              <div className={PASSAGE_ROW_LAYOUT_CLASS}>
                <div className="flex h-[1lh] items-center text-base leading-snug [grid-area:title]">
                  <Skeleton className="h-4 w-4/5" />
                </div>
                {/**
                  * 取得元・語数と時間・タグを読み込み後と同じ折り返しの並びに置き、1024px 未満のカードでタグが次の行に落ちる分の高さもそろえる
                  */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 [grid-area:meta]">
                  <div className="flex h-5 items-center">
                    <Skeleton className="h-3.5 w-36" />
                  </div>
                  <div className="flex h-5 items-center lg:hidden">
                    <Skeleton className="h-3.5 w-24" />
                  </div>
                  <div className="flex gap-1.5">
                    {[0, 1].map(tag => <Skeleton key={tag} className="h-5 w-14" radius="sm" />)}
                  </div>
                </div>
                <Skeleton className="h-6 w-[86px] [grid-area:badge]" radius="full" />
                <div className="hidden [grid-area:size] lg:block">
                  <div className="flex h-5 items-center">
                    <Skeleton className="h-3.5 w-12" />
                  </div>
                  <div className="mt-0.5 flex h-4 items-center">
                    <Skeleton className="h-3 w-10" />
                  </div>
                </div>
                <Skeleton className="h-6 w-16 [grid-area:status]" radius="full" />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
