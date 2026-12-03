/**
 * Repository のモックはマイページの Service のものを使い回す
 */
export { createMockLearningRecordRepository, createMockUserRepository, USER } from "../learning-record-service/fixtures"

/**
 * Asia/Tokyo では 2026-12-04（金曜）の 12:00
 */
export const FIXED_NOW = new Date("2026-12-04T03:00:00.000Z")

export const TODAY = "2026-12-04"
