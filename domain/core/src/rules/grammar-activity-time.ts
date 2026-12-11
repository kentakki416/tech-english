/**
 * 文法の活動を記録する時刻を決める。now と、同じユーザーの直前の活動の 1ms 後（created_at カラムはミリ秒まで）の遅いほうを返す
 */
export const resolveGrammarActivityTime = ({ latestCreatedAt, now }: { latestCreatedAt: Date | null; now: Date }): Date =>
  /**
   * 学習パスの報酬は、活動なしで続けて埋めたマスを活動の時刻で引き、ユニットの完了をいちばん遅いマスの時刻で決めるので、
   * 同じユーザーの活動の時刻はユーザーの行のロックを取った順に増える必要がある（now はロックの前に読むので、同じ時刻にも逆の順にもなる）
   */
  latestCreatedAt === null || latestCreatedAt.getTime() < now.getTime() ? now : new Date(latestCreatedAt.getTime() + 1)
