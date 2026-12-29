import Link from "next/link"
import Markdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { HorizontalScrollArea } from "@/components/ui/HorizontalScrollArea"
import { buildLegalTableLabel, rehypeLegalTableHeading } from "@/features/legal/legal-table"
import { rehypeLegalText } from "@/features/legal/rehype-legal-text"
import { defineClassNames } from "@/libs/class-names"

import { UnresolvedMark } from "./UnresolvedMark"

/**
 * 文書の名前のリンク（「外部送信について」）が行の途中で 2 つに分かれないよう、和文の字の間では折らない。
 * 空白では折れるので、空白を含むリンクの文字は行からはみ出さない
 */
const LINK_CLASS = `${defineClassNames("rounded-sm text-primary underline underline-offset-4 break-keep hover:text-primary-bright")} ${FOCUS_RING_CLASS}`

const COMPONENTS: Components = {
  a: ({ children, href = "" }) => href.startsWith("/")
    ? <Link className={LINK_CLASS} href={href}>{children}</Link>
    : <a className={LINK_CLASS} href={href}>{children}</a>,
  h1: ({ children }) => <h1 className="text-2xl leading-[1.5] font-semibold [word-break:auto-phrase]">{children}</h1>,
  h2: ({ children }) => <h2 className="mt-10 text-lg leading-[1.6] font-semibold [word-break:auto-phrase]">{children}</h2>,
  hr: () => <hr className="my-10 border-line" />,
  li: ({ children }) => <li className="pl-1">{children}</li>,
  mark: ({ children }) => <UnresolvedMark>{children}</UnresolvedMark>,
  ol: ({ children }) => <ol className="mt-3 list-decimal space-y-2 pl-6">{children}</ol>,
  p: ({ children }) => <p className="mt-4">{children}</p>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  table: ({ children, node }) => (
    <HorizontalScrollArea className="mt-5" frameClassName="rounded-control border border-line" ground="canvas" label={buildLegalTableLabel(node)}>
      <table className="w-full border-collapse text-left text-sm leading-[1.8]">{children}</table>
    </HorizontalScrollArea>
  ),
  /**
   * 375px で左の列（項目の名前）が 1 行 2 文字まで縮んで読みにくくならないよう、5 文字分の幅を残す
   */
  td: ({ children }) => <td className="border-t border-line px-3 py-2.5 align-top first:min-w-24">{children}</td>,
  th: ({ children }) => <th className="bg-raised px-3 py-2.5 align-bottom font-semibold first:min-w-24" scope="col">{children}</th>,
  ul: ({ children }) => <ul className="mt-2 list-disc space-y-1 pl-6">{children}</ul>,
}

/**
 * 法務の文書の Markdown を、頁の本文の HTML にして描く。【】の印は目立つ色で囲み、表のセルの改行のほかの HTML は描かない
 */
export function LegalMarkdown({ markdown }: { markdown: string }) {
  /**
   * 行間は文法の節の本文と同じ 1.9 にする。
   * Server Component のまま描き、Markdown の処理（react-markdown・remark）をブラウザに送らない
   */
  return (
    <div className="text-[15px] leading-[1.9] text-fg">
      <Markdown skipHtml components={COMPONENTS} rehypePlugins={[rehypeLegalText, rehypeLegalTableHeading]} remarkPlugins={[remarkGfm]}>
        {markdown}
      </Markdown>
    </div>
  )
}
