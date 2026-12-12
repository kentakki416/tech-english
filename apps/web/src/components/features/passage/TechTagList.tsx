/**
 * 英文の取得元に付いた技術タグを、等幅の小さな札で横に並べる。折り返すか・はみ出した分をどう見せるかは className で決める。タグが無ければ何も出さない
 */
export function TechTagList({ className = "", tags }: { className?: string; tags: string[] }) {
  if (tags.length === 0) return null
  return (
    <span className={`flex gap-1.5 ${className}`}>
      {tags.map(tag => (
        <span key={tag} className="rounded-sm border border-line-strong px-1.5 font-code text-[11px] leading-[18px] whitespace-nowrap text-fg-muted">{tag}</span>
      ))}
    </span>
  )
}
