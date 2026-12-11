import React, { FC, ReactNode } from "react"
import { twMerge } from "tailwind-merge"

interface LabelProps {
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}

/**
 * 入力欄のラベル。className で見た目を足す・上書きする
 */
const Label: FC<LabelProps> = ({ htmlFor, children, className }) => {
  return (
    <label
      htmlFor={htmlFor}
      className={twMerge(
        "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400",
        className
      )}
    >
      {children}
    </label>
  )
}

export default Label
