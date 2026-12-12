import { ButtonLink } from "@/components/ui/Button"

type Props = {
  recommendedPassageHref: string
}

/**
 * 問題一覧へ進むボタンと、おすすめの 1 問へ進むボタンを並べて出す
 */
export function PrimaryActions({ recommendedPassageHref }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      <ButtonLink href="/passages" variant="secondary">問題一覧</ButtonLink>
      <ButtonLink href={recommendedPassageHref}>おすすめの 1 問</ButtonLink>
    </div>
  )
}
