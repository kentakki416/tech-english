import { formatSeconds } from "@/libs/format"

/**
 * 解答の残り秒数を「残り 4:12」「超過 +1:05」のような 1 つの文にして返す。超過なら + を付けた超過の時間にする
 */
export const buildRemainingText = (remainingSeconds: number): string =>
  remainingSeconds < 0
    ? `超過 +${formatSeconds(-remainingSeconds)}`
    : `残り ${formatSeconds(remainingSeconds)}`
