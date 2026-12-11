import { type AudioMode, setAudioModeAsync } from "expo-audio"

const AUDIO_MODES = {
  /**
   * 効果音（単語帳のめくる音・解答画面の選択肢の音）。消音モードでは鳴らさず、ほかのアプリの音楽と混ぜる（iOS の ambient）
   */
  effect: { interruptionMode: "mixWithOthers", playsInSilentMode: false, shouldPlayInBackground: false },
  /**
   * 単語の発音・1 文。消音モードでも鳴らし、ほかのアプリの音楽は鳴らしている間だけ小さくする
   */
  pronunciation: { interruptionMode: "duckOthers", playsInSilentMode: true, shouldPlayInBackground: false },
  /**
   * 読み上げ。消音モードでも鳴らし、ほかのアプリの音楽は止める
   */
  readAloud: { interruptionMode: "doNotMix", playsInSilentMode: true, shouldPlayInBackground: false },
} as const satisfies Record<string, Partial<AudioMode>>

export type AudioModeKind = keyof typeof AUDIO_MODES

/**
 * 最後に頼んだモードと、その設定の Promise（同じモードなら setAudioModeAsync を呼ばない）。
 * モードの切り替えをここに集めるのは、効果音・発音・読み上げを鳴らす側がそれぞれ setAudioModeAsync を呼ぶと、
 * 後から呼んだ方のモードが残って取り違えるため（発音を聞いた後のめくる音が消音モードでも鳴る、など）
 */
let requestedAudioMode: { kind: AudioModeKind, ready: Promise<void> } | null = null

/**
 * 音声のモードを kind（効果音・発音・読み上げ）に切り替え、設定が効いたら解決する Promise を返す（setAudioModeAsync は後から効くので、
 * 待たずに play すると前のモードで鳴る）。最後に頼んだモードと同じなら設定し直さずに、そのときの Promise を返す。
 * 失敗しても投げずに警告を出す。web 表示では setAudioModeAsync が何もしない
 */
export const requestAudioMode = async (kind: AudioModeKind): Promise<void> => {
  if (requestedAudioMode?.kind === kind) return requestedAudioMode.ready
  /**
   * 失敗したら覚えたモードを捨てる（次に同じモードを頼んだときに設定し直す）
   */
  const ready = setAudioModeAsync(AUDIO_MODES[kind]).catch((error: unknown) => {
    console.warn("Failed to set audio mode:", error)
    if (requestedAudioMode?.ready === ready) requestedAudioMode = null
  })
  requestedAudioMode = { kind, ready }
  return ready
}
