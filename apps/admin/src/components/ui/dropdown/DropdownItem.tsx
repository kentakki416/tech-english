import Link from "next/link"
import type React from "react"

interface DropdownItemProps {
  tag?: "a" | "button";
  href?: string;
  onClick?: () => void;
  onItemClick?: () => void;
  baseClassName?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * メニューの項目 1 つ。tag が a で href があればリンク、それ以外はボタンにし、押すと onClick と onItemClick を呼ぶ
 */
export function DropdownItem({
  tag = "button",
  href,
  onClick,
  onItemClick,
  baseClassName = "block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900",
  className = "",
  children,
}: DropdownItemProps) {
  const combinedClasses = `${baseClassName} ${className}`.trim()

  /**
   * 項目を押したことを onClick と onItemClick に伝える。ボタンのときはクリックの既定の動作を止める
   */
  const notifyItemClick = (event: React.MouseEvent) => {
    /**
     * button は既定の動作を止めるので、form の submit には使えない（submit は素の button にする）
     */
    if (tag === "button") {
      event.preventDefault()
    }
    if (onClick) onClick()
    if (onItemClick) onItemClick()
  }

  if (tag === "a" && href) {
    return (
      <Link href={href} className={combinedClasses} onClick={notifyItemClick}>
        {children}
      </Link>
    )
  }

  return (
    <button onClick={notifyItemClick} className={combinedClasses}>
      {children}
    </button>
  )
}
