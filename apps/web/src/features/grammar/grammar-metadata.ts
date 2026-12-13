import type { Metadata } from "next"

/**
 * ログインせずに読める文法の頁の metadata（題名・説明・正規の URL・SNS で共有したときの表示）を作る。
 * 説明は教材の文なので、英語を囲むバッククォート（コードの印）を外す
 */
export const buildGrammarPageMetadata = ({ description, path, title }: { description: string, path: string, title: string }): Metadata => {
  const plainDescription = description.replaceAll("`", "")
  return {
    alternates: { canonical: path },
    description: plainDescription,
    openGraph: {
      description: plainDescription,
      locale: "ja_JP",
      siteName: "tech-english",
      title,
      type: "article",
      url: path,
    },
    title,
  }
}
