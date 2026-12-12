import { ButtonLink } from "@/components/ui/Button"
import type { PassageRecommendation } from "@/features/passage/passage-recommendation"

type Props = {
  recommendation: PassageRecommendation
}

/**
 * 問題一覧へ進むボタンと、おすすめの 1 問（未挑戦が残っていなければ、その知らせと解き直し）へ進むボタンを並べて出す
 */
export function PrimaryActions({ recommendation }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {recommendation.note && <p className="mr-1 text-sm text-fg-muted">{recommendation.note}</p>}
      <ButtonLink href="/passages" variant="secondary">問題一覧</ButtonLink>
      <ButtonLink href={recommendation.href}>{recommendation.label}</ButtonLink>
    </div>
  )
}
