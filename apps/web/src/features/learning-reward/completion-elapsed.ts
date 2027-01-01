/**
 * 完了の区画を出した時刻（performance.now() の値。まだ記録していなければ null）から、今までに経った ms を返す。記録していなければ 0
 */
export const measureMsSinceCompletionShown = (shownAt: number | null): number => (shownAt === null ? 0 : performance.now() - shownAt)
