import { ButtonLink } from "@/components/ui/Button"

type Props = {
  recommendedPassageHref: string
}

/**
 * 問題一覧へ進むボタンと、ランダムに 1 問解くボタンを並べて出す
 */
export function PrimaryActions({ recommendedPassageHref }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      <ButtonLink href="/passages" variant="secondary">問題一覧</ButtonLink>
      <ButtonLink href={recommendedPassageHref}>ランダムに 1 問解く</ButtonLink>
    </div>
  )
}
