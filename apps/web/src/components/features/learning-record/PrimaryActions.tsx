import { ButtonLink } from "@/components/ui/Button"

export function PrimaryActions() {
  return (
    <div className="flex flex-wrap gap-2">
      <ButtonLink href="/passages" variant="secondary">問題一覧</ButtonLink>
      <ButtonLink href="/passages/random">ランダムに 1 問解く</ButtonLink>
    </div>
  )
}
