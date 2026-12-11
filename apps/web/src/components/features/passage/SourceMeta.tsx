/**
 * 英文の取得元の名前を、幅に収まらなければ末尾を省いて 1 行で表示する
 */
export function SourceMeta({ name }: { name: string }) {
  return (
    <span className="inline-flex min-w-0 text-sm text-fg-muted">
      <span className="truncate">{name}</span>
    </span>
  )
}
