import { describeRescueRule, type StreakRescueRule } from "@/features/streak/streak-rescue"

import { RescuePips } from "./RescuePips"

/**
 * 救済のしくみの文と、印の見方（塗った印は使える救済、枠だけの印は空きの枠）を出す
 */
export function RescueExplanation({ className = "", earnIntervalDays, id, max }: { className?: string, id?: string } & StreakRescueRule) {
  return (
    <div className={`text-xs leading-relaxed text-fg-muted ${className}`} id={id}>
      <p className="max-w-[40em] [word-break:auto-phrase]">{describeRescueRule({ earnIntervalDays, max })}</p>
      {/**
        * 印は読み上げないので、印の見方も読み上げない
        */}
      <p aria-hidden className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1.5">
          <RescuePips available={1} max={1} />
          使える救済
        </span>
        <span className="inline-flex items-center gap-1.5">
          <RescuePips available={0} max={1} />
          空きの枠
        </span>
      </p>
    </div>
  )
}
