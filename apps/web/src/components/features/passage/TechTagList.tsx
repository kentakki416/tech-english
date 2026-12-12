/**
 * 英文の取得元に付いた技術タグを、等幅の小さな札で並べる。タグが無ければ何も出さない
 */
export function TechTagList({ className = "", tags }: { className?: string; tags: string[] }) {
  if (tags.length === 0) return null
  return (
    <span className={`flex flex-wrap gap-1.5 ${className}`}>
      {tags.map(tag => (
        <span key={tag} className="rounded-sm border border-line-strong px-1.5 font-code text-[11px] leading-[18px] text-fg-muted">{tag}</span>
      ))}
    </span>
  )
}
