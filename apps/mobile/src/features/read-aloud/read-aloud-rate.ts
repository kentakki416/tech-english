import AsyncStorage from "@react-native-async-storage/async-storage"

export type ReadAloudRate = 0.75 | 1 | 1.25

export const READ_ALOUD_RATES: readonly ReadAloudRate[] = [0.75, 1, 1.25]

export const DEFAULT_READ_ALOUD_RATE: ReadAloudRate = 1

/**
 * 読み上げの速度を端末に保存するキー。web（localStorage）と同じ
 */
const RATE_STORAGE_KEY = "read-aloud-rate"

/**
 * 値が、選べる読み上げの速度（READ_ALOUD_RATES）のどれかかを判定する
 */
const isReadAloudRate = (value: unknown): value is ReadAloudRate => READ_ALOUD_RATES.includes(value as ReadAloudRate)

/**
 * 端末（AsyncStorage）に保存した読み上げの速度を読む。無い・読めない・不正な値なら 1 倍を返す
 */
export const readReadAloudRate = async (): Promise<ReadAloudRate> => {
  try {
    const storedRate = await AsyncStorage.getItem(RATE_STORAGE_KEY)
    const rate = storedRate === null ? null : Number(storedRate)
    return isReadAloudRate(rate) ? rate : DEFAULT_READ_ALOUD_RATE
  } catch {
    return DEFAULT_READ_ALOUD_RATE
  }
}

/**
 * 読み上げの速度を端末（AsyncStorage）に保存する。保存できなくても投げない
 */
export const writeReadAloudRate = async (rate: ReadAloudRate): Promise<void> => {
  try {
    await AsyncStorage.setItem(RATE_STORAGE_KEY, String(rate))
  } catch {
    // 保存できなくても、開いている画面では選んだ速度で再生を続けられる（次に開いたときは保存していた速度になる）
  }
}

/**
 * READ_ALOUD_RATES で rate の次の速度を返す。最後の次は最初に戻る
 */
export const findNextReadAloudRate = (rate: ReadAloudRate): ReadAloudRate =>
  READ_ALOUD_RATES[(READ_ALOUD_RATES.indexOf(rate) + 1) % READ_ALOUD_RATES.length] ?? DEFAULT_READ_ALOUD_RATE
