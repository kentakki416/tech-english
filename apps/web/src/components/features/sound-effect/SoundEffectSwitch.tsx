"use client"

import { Switch } from "@/components/ui/Switch"
import { useSoundEffects } from "@/libs/sound-effects"

/**
 * 「効果音を鳴らす」のスイッチ。useSoundEffects が覚えている効果音のオン・オフを出し、切り替えるとその場で保存する
 */
export function SoundEffectSwitch() {
  const { isEnabled, toggleSoundEnabled } = useSoundEffects()

  return (
    <div className="mt-4">
      <Switch checked={isEnabled} label="効果音を鳴らす" onChange={toggleSoundEnabled} />
    </div>
  )
}
