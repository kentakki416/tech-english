import { LoadingWait } from "@/components/ui/LoadingWait"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

/**
 * 最終確認画面と完了画面を読み込む間に出す骨組み。見出し、リード、内容の表、ボタンの形を灰色で並べ、待ちの明かりの点を出す
 */
export default function CheckoutLoading() {
  return (
    <main className="relative mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <LoadingStatus />
      <LoadingWait placement="card" position="upper" variant="lights" />
      <Skeleton className="h-7 w-56 max-w-full" />
      <Skeleton className="mt-2 h-5 w-80 max-w-full" />
      <Skeleton className="mt-6 h-[420px] w-full" radius="card" />
      <Skeleton className="mt-6 h-11 w-72 max-w-full" />
      <Skeleton className="mt-6 h-[54px] w-full sm:w-64" />
    </main>
  )
}
