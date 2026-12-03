import Link from "next/link"

export function PrimaryActions() {
  return (
    <div className="flex flex-wrap gap-2">
      <Link
        className="grid h-10 place-items-center rounded-lg border border-line-strong px-4 text-sm text-fg outline-none hover:bg-raised focus-visible:ring-2 focus-visible:ring-focus/60"
        href="/passages"
      >
        問題一覧
      </Link>
      <Link
        className="grid h-10 place-items-center rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary outline-none hover:bg-primary-bright focus-visible:ring-2 focus-visible:ring-focus/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
        href="/passages/random"
      >
        ランダムに 1 問解く
      </Link>
    </div>
  )
}
