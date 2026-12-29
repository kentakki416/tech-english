import type { SourceCollectionResultStatus } from "@repo/domain"

export type SourceCollectionStatus = SourceCollectionResultStatus

export type SourceCollectionResult = {
  createdPassageCount: number
  fetchedDocumentCount: number
  status: SourceCollectionStatus
}
