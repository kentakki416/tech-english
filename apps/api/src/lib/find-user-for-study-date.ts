import type { User } from "@repo/domain"

import type { UserRepository } from "../repository"

/**
 * 学習の記録の日付（study_date）と今日を、そのユーザーのタイムゾーンで決めるために、ユーザーを primary から読む。居なければ null を返す
 */
export const findUserForStudyDate = async (userId: number, repo: { userRepository: UserRepository }): Promise<User | null> =>
  /**
   * read replica から読むと、タイムゾーンを変えた直後に replica の遅れで前のタイムゾーンの日付になり、
   * 記録の study_date や、それと比べる今日が 1 日ずれる（連続日数・その日の最初か・カレンダーがずれる）ため
   */
  repo.userRepository.findById(userId, { fromPrimary: true })
