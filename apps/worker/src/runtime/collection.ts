import type { DrizzleClient } from "@repo/db"
import { buildCollectorUserAgent } from "@repo/domain"

import { GitHubContentClient } from "../client/github"
import {
  DrizzlePassageRepository,
  DrizzleSourceDocumentRepository,
  DrizzleSourceRepository,
} from "../repository/drizzle"
import type { CollectSourceByIdInput } from "../service/collection/collect-source-by-id"
import type { SourceCollectionResult } from "../service/collection/types"

/**
 * 収集の service を、Repository と GitHub の client を結線した形で使う
 */
export type CollectionRuntime = {
  collectSourceById: (input: CollectSourceByIdInput) => Promise<SourceCollectionResult>
}

/**
 * 収集の service を、Repository と GitHub の client を結線して読み込む関数を作る。返す関数は初めて呼ばれたときに
 * 収集の service（@repo/passage-extractor を値として読む）を import() し、何度呼んでも import() は 1 回だけ（2 回目からは同じ Promise を返す）
 */
export const createCollectionRuntimeLoader = (input: {
  contactUrl: string | undefined
  db: DrizzleClient
  token: string | undefined
}): (() => Promise<CollectionRuntime>) => {
  let collectionRuntime: Promise<CollectionRuntime> | null = null
  return async () => {
    /**
     * @repo/passage-extractor は jsdom を読むので、起動時に読むと worker の他のジョブと起動が重くなり、メモリも使い続けるため、
     * 初めて使うときに読む
     */
    collectionRuntime ??= import("../service/collection/collect-source-by-id.js").then(
      (collectionModule) => {
        const repo = {
          passageRepository: new DrizzlePassageRepository(input.db),
          sourceDocumentRepository: new DrizzleSourceDocumentRepository(input.db),
          sourceRepository: new DrizzleSourceRepository(input.db),
        }
        const deps = {
          githubContentClient: new GitHubContentClient({
            token: input.token,
            userAgent: buildCollectorUserAgent(input.contactUrl),
          }),
        }
        return { collectSourceById: async (collectInput) => collectionModule.collectSourceById(collectInput, repo, deps) }
      },
    )
    return collectionRuntime
  }
}
