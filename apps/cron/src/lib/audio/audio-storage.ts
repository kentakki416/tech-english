/**
 * mp3 の保存先を今の環境で使ってよいかを判定する。production で local の保存先だけ false にする。
 * production の local の保存先はコンテナの一時領域で、タスクが終わると mp3 が消えるのに
 * passage_audios が ready になり、利用者に読み込めない音声を配ってしまうので使わない（production の api は /media も配信しない）
 */
export const isAudioStorageAllowed = (input: { nodeEnv: string; storageType: "local" | "s3" }): boolean =>
  input.nodeEnv !== "production" || input.storageType !== "local"
