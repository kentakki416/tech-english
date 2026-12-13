"use client"

import { useState, useTransition } from "react"

import type { UpdateTimezoneResult } from "@/app/(with-nav)/settings/actions"
import type { TimezoneOptionGroups } from "@/features/user/timezone-options"
import { defineClassNames } from "@/libs/class-names"

type UpdateTimezoneAction = (timezone: string) => Promise<UpdateTimezoneResult>

const inputClass = defineClassNames("h-11 rounded-lg border-2 border-line-control bg-canvas px-3 py-2 text-sm text-fg outline-none focus:border-focus focus:ring-4 focus:ring-focus/15 disabled:opacity-70")

/**
 * タイムゾーンを、よく使うものとすべてのものの 2 つの組に分けたセレクトで選ばせる。選び直すとその場で action に送って保存し、保存中・保存できた・失敗の文言を出す。
 * 保存に失敗したら選ぶ前のタイムゾーンに戻す
 */
export function TimezoneSelect({
  action,
  initialTimezone,
  timezoneGroups,
}: {
  action: UpdateTimezoneAction
  initialTimezone: string
  timezoneGroups: TimezoneOptionGroups
}) {
  const [timezone, setTimezone] = useState(initialTimezone)
  const [saveResult, setSaveResult] = useState<UpdateTimezoneResult | null>(null)
  const [isPending, startTransition] = useTransition()

  /**
   * 選んだタイムゾーンをすぐセレクトに出して action で保存し、結果を saveResult に入れる。失敗したら選ぶ前のタイムゾーンに戻す
   */
  const saveTimezone = (nextTimezone: string) => {
    const previousTimezone = timezone
    setTimezone(nextTimezone)
    setSaveResult(null)
    startTransition(async () => {
      const updateResult = await action(nextTimezone)
      startTransition(() => {
        setSaveResult(updateResult)
        if (updateResult.status === "error") setTimezone(previousTimezone)
      })
    })
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <select
        aria-label="タイムゾーン"
        className={`${inputClass} block w-full sm:w-80`}
        disabled={isPending}
        onChange={event => saveTimezone(event.target.value)}
        value={timezone}
      >
        <optgroup label="よく使うタイムゾーン">
          {timezoneGroups.common.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </optgroup>
        <optgroup label="すべてのタイムゾーン（地域/都市）">
          {timezoneGroups.others.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </optgroup>
      </select>
      {isPending && <p className="text-sm text-fg-faint" role="status">保存しています…</p>}
      {!isPending && saveResult?.status === "saved" && <p className="text-sm text-correct" role="status">タイムゾーンを保存しました</p>}
      {!isPending && saveResult?.status === "error" && (
        <p className="text-sm text-wrong" role="alert">保存に失敗しました。時間をおいて再度お試しください。</p>
      )}
    </div>
  )
}
