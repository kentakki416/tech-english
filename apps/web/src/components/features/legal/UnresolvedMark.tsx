import { splitByUnresolvedMarks } from "@/features/legal/unresolved-marks"

/**
 * オーナーが埋める・決めるところ（【】の印）を、下書きの文面のまま出ていることがひと目で分かる色で囲む
 */
export function UnresolvedMark({ children }: { children: React.ReactNode }) {
  return <mark className="rounded-sm bg-warning/15 px-1 font-semibold text-warning outline outline-warning/60">{children}</mark>
}

/**
 * text を、【】の印の部分だけ UnresolvedMark で囲んで出す
 */
export function UnresolvedMarkedText({ text }: { text: string }) {
  return splitByUnresolvedMarks(text).map((part, index) =>
    part.isUnresolvedMark ? <UnresolvedMark key={index}>{part.text}</UnresolvedMark> : part.text,
  )
}
