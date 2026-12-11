import { createHash } from "node:crypto"

import type { PassageBlock } from "@repo/domain"

import { AUDIO_TEXT_VERSION } from "../../const/audio"

import { listReadAloudBlocks } from "./read-aloud-blocks"

/**
 * 読み上げる本文と voice のハッシュ（passage_audios.text_hash。保存キーにも入る）を作る。
 * 読み上げるブロックの [blockIndex, text]・AUDIO_TEXT_VERSION・voiceId の JSON の SHA-256（hex）なので、
 * 和訳と code のブロックの変更では変わらない
 */
export const calculateAudioTextHash = (input: { blocks: PassageBlock[]; voiceId: string }): string => {
  const payload = JSON.stringify({
    blocks: listReadAloudBlocks(input.blocks).map((block) => [block.blockIndex, block.text]),
    version: AUDIO_TEXT_VERSION,
    /**
     * voice を含めるのは、声を変えたときに保存キーを変え、CDN の長期キャッシュに古い声が残らないようにするため
     * （voiceId は buildAudioVoiceId の値。fake は `fake:<voice>` なので、fake と Polly の切り替えでも hash が変わる）
     */
    voiceId: input.voiceId,
  })
  return createHash("sha256").update(payload).digest("hex")
}
