const FAKE_VOICE_ID_PREFIX = "fake:"

/**
 * passage_audios.voice_id と text_hash に入れる voice を作る。fake（無音の mp3）は `fake:<voice>`（例：`fake:Joanna`）、polly は voiceId のまま返す
 */
export const buildAudioVoiceId = (input: { provider: "fake" | "polly"; voiceId: string }): string =>
  // fake を Polly と同じ値にすると、polly に切り替えても voice も hash も保存キーも同じで作り直されず、CDN の長期キャッシュに無音の mp3 が残る。
  // 値を分けると voice が違う ready の行として確保され、hash も保存キーも変わる
  (input.provider === "fake" ? `${FAKE_VOICE_ID_PREFIX}${input.voiceId}` : input.voiceId)
