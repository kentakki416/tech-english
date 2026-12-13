import type { PassageAudioRepository, PassageRepository, ReadingAttemptRepository } from "../../src/repository"

/**
 * PassageAudioRepository のメソッドを vi.fn にしたモックを作る。戻り値は決めていないので、テストごとに mockResolvedValue で決める
 */
export const createMockPassageAudioRepository = () => ({
  findByPassageId: vi.fn<PassageAudioRepository["findByPassageId"]>(),
  findByPassageIds: vi.fn<PassageAudioRepository["findByPassageIds"]>(),
  requestRegeneration: vi.fn<PassageAudioRepository["requestRegeneration"]>(),
  resetFailed: vi.fn<PassageAudioRepository["resetFailed"]>(),
})

/**
 * PassageRepository のメソッドを vi.fn にしたモックを作る。戻り値は決めていないので、テストごとに mockResolvedValue で決める
 */
export const createMockPassageRepository = () => ({
  clearAttention: vi.fn<PassageRepository["clearAttention"]>(),
  countByStatus: vi.fn<PassageRepository["countByStatus"]>(),
  countPublished: vi.fn<PassageRepository["countPublished"]>(),
  findAdminDetail: vi.fn<PassageRepository["findAdminDetail"]>(),
  findAdminList: vi.fn<PassageRepository["findAdminList"]>(),
  findAttemptContentById: vi.fn<PassageRepository["findAttemptContentById"]>(),
  findIncompletePublishedIds: vi.fn<PassageRepository["findIncompletePublishedIds"]>(),
  findPublishedById: vi.fn<PassageRepository["findPublishedById"]>(),
  findPublishedIds: vi.fn<PassageRepository["findPublishedIds"]>(),
  findPublishedPage: vi.fn<PassageRepository["findPublishedPage"]>(),
  findPublishedTags: vi.fn<PassageRepository["findPublishedTags"]>(),
  findRandomPublishedId: vi.fn<PassageRepository["findRandomPublishedId"]>(),
  resetForRegeneration: vi.fn<PassageRepository["resetForRegeneration"]>(),
  restoreRejected: vi.fn<PassageRepository["restoreRejected"]>(),
  transitionStatus: vi.fn<PassageRepository["transitionStatus"]>(),
  updateDraftContent: vi.fn<PassageRepository["updateDraftContent"]>(),
})

/**
 * ReadingAttemptRepository のメソッドを vi.fn にしたモックを作る。戻り値は決めていないので、テストごとに mockResolvedValue で決める
 */
export const createMockReadingAttemptRepository = () => ({
  countNewPassagesStartedOn: vi.fn<ReadingAttemptRepository["countNewPassagesStartedOn"]>(),
  createInProgress: vi.fn<ReadingAttemptRepository["createInProgress"]>(),
  expireStale: vi.fn<ReadingAttemptRepository["expireStale"]>(),
  findAliveInProgress: vi.fn<ReadingAttemptRepository["findAliveInProgress"]>(),
  findAliveInProgressByUser: vi.fn<ReadingAttemptRepository["findAliveInProgressByUser"]>(),
  findAnswersByAttemptId: vi.fn<ReadingAttemptRepository["findAnswersByAttemptId"]>(),
  findByIdForUser: vi.fn<ReadingAttemptRepository["findByIdForUser"]>(),
  findWordLookupsWithMeaning: vi.fn<ReadingAttemptRepository["findWordLookupsWithMeaning"]>(),
  hasAttempted: vi.fn<ReadingAttemptRepository["hasAttempted"]>(),
  insertAnswers: vi.fn<ReadingAttemptRepository["insertAnswers"]>(),
  insertWordLookups: vi.fn<ReadingAttemptRepository["insertWordLookups"]>(),
  markSubmitted: vi.fn<ReadingAttemptRepository["markSubmitted"]>(),
  summarizeByPassageIds: vi.fn<ReadingAttemptRepository["summarizeByPassageIds"]>(),
})
