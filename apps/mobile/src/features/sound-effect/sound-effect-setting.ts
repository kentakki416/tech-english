import AsyncStorage from "@react-native-async-storage/async-storage"

/**
 * 効果音のオン / オフ（web は localStorage の同じキー）。単語帳と解答画面で共通。保存した値はアカウント削除の AsyncStorage.clear() で一緒に消える
 * （モジュールに持った値はアプリを開き直すまで残る）。
 * 単語帳だけにあったときの名前のまま。変えると、単語帳でオフにしている人の設定が消えるため
 */
const SOUND_EFFECT_STORAGE_KEY = "tech-english:vocabulary-sound"

const listeners = new Set<() => void>()

/**
 * 画面をまたいで 1 つだけ持つ（画面ごとに持つと、両方が開いているときに片方の切り替えがもう片方に効かない）
 */
let isEnabled = true

/**
 * AsyncStorage を読みに行くのは、最初に購読されたときの 1 回だけ
 */
let loading: Promise<void> | null = null

/**
 * 購読している画面すべてに、効果音の設定が変わったことを知らせる
 */
const notifyListeners = () => {
  for (const listener of listeners) listener()
}

/**
 * 端末（AsyncStorage）に保存した効果音の設定を読み、off ならオフにして購読している画面に知らせる。何度呼んでも読みに行くのは 1 回だけ
 */
const loadSoundEffectSetting = () => {
  loading ??= AsyncStorage.getItem(SOUND_EFFECT_STORAGE_KEY)
    .then((storedSetting) => {
      if (storedSetting !== "off") return
      isEnabled = false
      notifyListeners()
    })
    .catch((error: unknown) => console.warn("Failed to read sound effect setting:", error))
}

/**
 * 効果音の設定が変わったときに listener を呼ぶよう登録し、登録を外す関数を返す。最初の登録のときに保存した設定を読みに行く
 */
export const subscribeSoundEffectSetting = (listener: () => void) => {
  loadSoundEffectSetting()
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * 効果音がオンかを返す
 */
export const readSoundEffectSetting = (): boolean => isEnabled

/**
 * 効果音のオン / オフを切り替えて購読している画面に知らせ、端末（AsyncStorage）に保存する
 */
export const toggleSoundEffectSetting = () => {
  isEnabled = !isEnabled
  notifyListeners()
  /**
   * 保存に失敗しても、開いている画面では切り替えた設定で鳴らす
   */
  void AsyncStorage.setItem(SOUND_EFFECT_STORAGE_KEY, isEnabled ? "on" : "off")
    .catch((error: unknown) => console.warn("Failed to save sound effect setting:", error))
}
