/**
 * 最初の束の語を、新しい単語として出す順に並べる。難しさの低い順にし、同じ難しさの中は分野を 1 語ずつ順に回す。
 * 分野の順（最初に出てきた順）と、分野の中の語の順は渡した順のまま
 */
export const orderStarterVocabularyEntries = <T extends { category: string; difficulty: number }>(entries: readonly T[]): T[] => {
  const difficulties = [...new Set(entries.map((entry) => entry.difficulty))].sort((a, b) => a - b)
  return difficulties.flatMap((difficulty) => {
    const queues = new Map<string, T[]>()
    entries
      .filter((entry) => entry.difficulty === difficulty)
      .forEach((entry) => queues.set(entry.category, [...(queues.get(entry.category) ?? []), entry]))
    const roundCount = Math.max(...[...queues.values()].map((queue) => queue.length))
    /**
     * 分野ごとに続けて出すと同じ種類の語ばかりが 1 回分に並ぶので、1 語ずつ分野を替える
     */
    return Array.from({ length: roundCount }, (_, round) =>
      [...queues.values()].flatMap((queue) => (round < queue.length ? [queue[round]] : [])),
    ).flat()
  })
}
