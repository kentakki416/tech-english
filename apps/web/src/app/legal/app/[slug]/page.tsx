import LegalDocumentPage, { generateMetadata, generateStaticParams } from "@/app/legal/(guest)/[slug]/page"

/**
 * ログインしていない人の版と同じく、ビルドのときに HTML にする。segment の設定は re-export すると Next.js が読まずに既定の値を使うので、ここに書く
 */
export const dynamic = "force-static"
export const dynamicParams = false

export { generateMetadata, generateStaticParams }

export default LegalDocumentPage
