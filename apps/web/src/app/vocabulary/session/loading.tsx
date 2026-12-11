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
      <main className="flex flex-1 flex-col justify-center px-4 py-8 sm:py-12">
        <div className="relative mx-auto w-full max-w-[560px]">
          <Skeleton className="h-[440px] w-full sm:h-[380px]" radius="xl" />
          <div className="mt-14 flex h-24 flex-col items-center">
            <Skeleton className="h-11 w-44" radius="control" />
            <Skeleton className="mt-3 h-4 w-60" />
          </div>
          <LoadingWait label="カードを用意しています" placement="card" variant="lights" />
        </div>
      </main>
    </div>
  )
}
