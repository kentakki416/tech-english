import type { GrammarPublicExercise } from "@repo/api-schema"

/**
 * FNV-1a（32 bit）の初期値と素数
 */
const FNV_OFFSET = 2166136261
const FNV_PRIME = 16777619

/**
 * 線形合同法の係数（Numerical Recipes の 32 bit の値）
 */
const LCG_MULTIPLIER = 1664525
const LCG_INCREMENT = 1013904223

const UINT32_RANGE = 2 ** 32

/**
 * ログインしていない人に見本の 4 択を並べるときに、利用者の id の代わりに使う値（利用者の id は 1 から）
 */
export const GUEST_LEARNER_ID = 0

/**
 * 文字列を FNV-1a（32 bit）でハッシュし、符号なし 32 bit の整数を返す
 */
const hashText = (text: string): number => {
  let hash = FNV_OFFSET
  for (const char of text) {
    hash ^= char.codePointAt(0) ?? 0
    hash = Math.imul(hash, FNV_PRIME) >>> 0
  }
  return hash
}

/**
 * 線形合同法で種を 1 つ進め、次の種（符号なし 32 bit の整数）を返す
 */
const advanceSeed = (seed: number): number => (Math.imul(seed, LCG_MULTIPLIER) + LCG_INCREMENT) >>> 0

/**
 * 文法の 4 択の選択肢の表示の順を決める。利用者と設問で決まる種で選択肢の番号を混ぜ（Fisher–Yates）、表示の位置ごとの元の番号を返す。
 * 同じ利用者と設問ではいつも同じ順
 */
export const orderChoices = ({
  choiceCount,
  exerciseKey,
  learnerId,
}: {
  choiceCount: number
  exerciseKey: string
  learnerId: number
}): number[] => {
  const order = Array.from({ length: choiceCount }, (_, index) => index)
  let seed = hashText(`${learnerId}:${exerciseKey}`)
  for (let position = order.length - 1; position > 0; position--) {
    seed = advanceSeed(seed)
    /**
     * 線形合同法の下位のビットは周期が短いので、位置は上位のビットから決める（種を 2^32 で割った割合を使う）
     */
    const swapWith = Math.floor((seed / UINT32_RANGE) * (position + 1))
    ;[order[position], order[swapWith]] = [order[swapWith], order[position]]
  }
  return order
}

/**
 * 練習問題ごとの選択肢の表示の順を、問題のキーから引ける Map にする。値は表示の位置ごとの元の番号で、4 択でない問題は空
 */
export const buildChoiceOrders = (exercises: readonly GrammarPublicExercise[], learnerId: number): Map<string, number[]> =>
  new Map(exercises.map(exercise => [
    exercise.key,
    exercise.type === "choice" ? orderChoices({ choiceCount: exercise.choices.length, exerciseKey: exercise.key, learnerId }) : [],
  ]))
