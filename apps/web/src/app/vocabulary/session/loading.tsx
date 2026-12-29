import { BottomActionBar } from "@/components/features/navigation/BottomActionBar"
import { LoadingWait } from "@/components/ui/LoadingWait"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

/**
 * 単語帳の 1 回分を読み込む間に出す骨組み。上のバーと、カード・答えるボタンの形を灰色で並べ、「カードを用意しています」の待ちの明かりを出す
 */
export default function VocabularySessionLoading() {
  return (
    <div className="flex min-h-dvh flex-col">
      <LoadingStatus />
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-3 sm:px-4">
        <div className="flex w-24 px-2">
          <Skeleton className="h-5 w-14" />
        </div>
        <Skeleton className="mx-auto h-5 w-12" />
        <div className="flex w-24 justify-end">
          <Skeleton className="size-7" radius="full" />
        </div>
      </div>
      <main className="flex flex-1 flex-col justify-center px-4 py-8 sm:py-12 short-window:py-2">
        <div className="relative w-full">
          {/**
            * 高さ 500px 以下は、中身の高さに詰めたカード（横向きのスマートフォンで約 250px）に近づける
            */}
          <Skeleton className="mx-auto h-[440px] w-full max-w-[560px] sm:h-[380px] short-window:h-64" radius="xl" />
          {/**
            * 読み込んだ後のカードと同じ張り付く区画に置き、高さ 500px 以下で「めくる」が読み込みの前後で跳ばないようにする
            */}
          <BottomActionBar className="mt-14 short-window:-mx-4 short-window:mt-8 short-window:px-4" placement="page-bottom" stickyBelow="short-window">
            <div className="flex h-24 flex-col items-center short-window:h-auto">
              <Skeleton className="h-11 w-44" radius="control" />
              <Skeleton className="mt-3 h-4 w-60 short-window:mt-1.5" />
            </div>
          </BottomActionBar>
          <LoadingWait label="カードを用意しています" placement="card" variant="lights" />
        </div>
      </main>
    </div>
  )
}
