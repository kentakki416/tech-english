import type { User } from "@repo/domain"

import type { UserRepository } from "../repository"

/**
 * primary から読む。read replica から読むと、タイムゾーンを変えた直後の記録が replica の遅れで前のタイムゾーンの study_date になり、
 * 連続日数とカレンダーが 1 日ずれうるため
 */
export const findUserForStudyDate = async (userId: number, repo: { userRepository: UserRepository }): Promise<User | null> =>
  repo.userRepository.findById(userId, { fromPrimary: true })
