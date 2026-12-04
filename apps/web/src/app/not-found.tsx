import { ButtonLink } from "@/components/ui/Button"
import { FallbackScreen } from "@/components/ui/FallbackScreen"

export default function NotFound() {
  return (
    <FallbackScreen code="404" description="お探しのページは存在しないか、移動した可能性があります。" title="ページが見つかりません">
      <ButtonLink href="/">ホームへ戻る</ButtonLink>
    </FallbackScreen>
  )
}
