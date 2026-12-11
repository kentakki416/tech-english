import { ButtonLink } from "@/components/ui/Button"
import { FallbackScreen } from "@/components/ui/FallbackScreen"

/**
 * 頁が見つからないときに、404 と「ページが見つかりません」の知らせ、ホームへ戻るリンクを表示する
 */
export default function NotFound() {
  return (
    <FallbackScreen description="お探しのページは存在しないか、移動した可能性があります。" statusCode="404" title="ページが見つかりません">
      <ButtonLink href="/">ホームへ戻る</ButtonLink>
    </FallbackScreen>
  )
}
