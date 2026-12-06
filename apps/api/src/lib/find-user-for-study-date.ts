import type { User } from "@repo/domain"

import type { UserRepository } from "../repository"

/**
 * primary から読む。read replica から読むと、タイムゾーンを変えた直後に replica の遅れで前のタイムゾーンの日付になり、
 * 記録の study_date や、それと比べる今日が 1 日ずれる（連続日数・その日の最初か・カレンダーがずれる）ため
 */
export const findUserForStudyDate = async (userId: number, repo: { userRepository: UserRepository }): Promise<User | null> =>
  repo.userRepository.findById(userId, { fromPrimary: true })
