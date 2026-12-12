import "server-only"

import { readFile } from "node:fs/promises"
import path from "node:path"

import type { LegalDocumentSlug } from "./legal-documents"

/**
 * `next build`・`next dev`・テストは apps/web を作業ディレクトリにして動くので、そこから辿る
 */
const LEGAL_CONTENT_DIR = path.join(process.cwd(), "src/content/legal")

/**
 * slug の文書の文面（Markdown）を読んで返す
 */
export const readLegalMarkdown = async (slug: LegalDocumentSlug): Promise<string> =>
  readFile(path.join(LEGAL_CONTENT_DIR, `${slug}.md`), "utf8")
