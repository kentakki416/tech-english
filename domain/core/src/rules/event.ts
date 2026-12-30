/**
 * 申告したイベントの時刻が、受け取った時刻より前にずれてよい長さ（ミリ秒）。クライアントが送るまでの遅れと端末の時計のずれを見込み、これより前の時刻は時計が狂った端末か作った値とみなす
 */
const MAX_OCCURRED_AT_BEFORE_RECEIVED_MS = 60 * 60 * 1000

/**
 * 申告したイベントの時刻が、受け取った時刻より後にずれてよい長さ（ミリ秒）。端末の時計のずれだけを見込む
 */
const MAX_OCCURRED_AT_AFTER_RECEIVED_MS = 5 * 60 * 1000

/**
 * クライアントが申告したイベントの時刻から、記録に使う時刻を決める。
 * 申告した時刻が受け取った時刻の MAX_OCCURRED_AT_BEFORE_RECEIVED_MS 前から MAX_OCCURRED_AT_AFTER_RECEIVED_MS 後まで（両端を含む）にあれば申告した時刻を、外れているか読めない日付（Invalid Date）なら受け取った時刻を返す
 */
export const resolveEventOccurredAt = (reportedOccurredAt: Date, receivedAt: Date): Date => {
  const offsetFromReceivedMs = reportedOccurredAt.getTime() - receivedAt.getTime()
  // Invalid Date は差が NaN になってどちらの比較も false になるので、受け取った時刻を返す
  const isWithinAcceptedRange = offsetFromReceivedMs >= -MAX_OCCURRED_AT_BEFORE_RECEIVED_MS && offsetFromReceivedMs <= MAX_OCCURRED_AT_AFTER_RECEIVED_MS
  return isWithinAcceptedRange ? reportedOccurredAt : receivedAt
}
