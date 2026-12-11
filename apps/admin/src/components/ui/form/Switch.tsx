"use client"
import { useState } from "react"

interface SwitchProps {
  label: string;
  defaultChecked?: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
  color?: "blue" | "gray";
}

/**
 * 入・切のスイッチとラベル。押すと入・切を切り替えて onChange に渡し、disabled なら何もしない。color で入のときの色を変える
 */
export default function Switch({
  label,
  defaultChecked = false,
  disabled = false,
  onChange,
  color = "blue",
}: SwitchProps) {
  const [isChecked, setIsChecked] = useState(defaultChecked)

  /**
   * disabled でなければ入・切を切り替え、新しい状態を onChange に渡す
   */
  const toggleChecked = () => {
    if (disabled) return
    const nextChecked = !isChecked
    setIsChecked(nextChecked)
    if (onChange) {
      onChange(nextChecked)
    }
  }

  const switchColors =
    color === "blue"
      ? {
        background: isChecked
          ? "bg-brand-500 "
          : "bg-gray-200 dark:bg-white/10",
        knob: isChecked
          ? "translate-x-full bg-white"
          : "translate-x-0 bg-white",
      }
      : {
        background: isChecked
          ? "bg-gray-800 dark:bg-white/10"
          : "bg-gray-200 dark:bg-white/10",
        knob: isChecked
          ? "translate-x-full bg-white"
          : "translate-x-0 bg-white",
      }

  return (
    <label
      className={`flex cursor-pointer select-none items-center gap-3 text-sm font-medium ${
        disabled ? "text-gray-400" : "text-gray-700 dark:text-gray-400"
      }`}
      onClick={toggleChecked}
    >
      <div className="relative">
        <div
          className={`block transition duration-150 ease-linear h-6 w-11 rounded-full ${
            disabled
              ? "bg-gray-100 pointer-events-none dark:bg-gray-800"
              : switchColors.background
          }`}
        ></div>
        <div
          className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full shadow-theme-sm duration-150 ease-linear transform ${switchColors.knob}`}
        ></div>
      </div>
      {label}
    </label>
  )
}
