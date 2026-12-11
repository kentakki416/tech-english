"use client"
import React, { createContext, useContext, useState, useEffect } from "react"

type SidebarContextType = {
  isExpanded: boolean;
  isMobileOpen: boolean;
  isHovered: boolean;
  activeItem: string | null;
  openSubmenu: string | null;
  toggleSidebar: () => void;
  toggleMobileSidebar: () => void;
  setIsHovered: (isHovered: boolean) => void;
  setActiveItem: (item: string | null) => void;
  toggleSubmenu: (item: string) => void;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined)

/**
 * SidebarProvider が渡すサイドバーの状態と操作を返す。SidebarProvider の外で呼ぶと例外を投げる
 */
export const useSidebar = () => {
  const context = useContext(SidebarContext)
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider")
  }
  return context
}

/**
 * サイドバーの状態（広い画面での展開・スマホ幅での開閉・マウスが乗っているか・選択中の項目・開いているサブメニュー）と、
 * それを変える操作を子に渡す。画面の幅が 768px 未満の間は展開しない扱いにし、768px 以上に戻るとスマホ幅のサイドバーを閉じる
 */
export const SidebarProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isExpanded, setIsExpanded] = useState(true)
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const [activeItem, setActiveItem] = useState<string | null>(null)
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null)

  useEffect(() => {
    /**
     * 今の画面の幅がスマホ幅（768px 未満）かを isMobile に入れ、スマホ幅でなければスマホ幅のサイドバーを閉じる
     */
    const syncSidebarWithWindowWidth = () => {
      const isMobileWidth = window.innerWidth < 768
      setIsMobile(isMobileWidth)
      if (!isMobileWidth) {
        setIsMobileOpen(false)
      }
    }

    syncSidebarWithWindowWidth()
    window.addEventListener("resize", syncSidebarWithWindowWidth)

    return () => {
      window.removeEventListener("resize", syncSidebarWithWindowWidth)
    }
  }, [])

  /**
   * 広い画面のサイドバーの展開と折りたたみを切り替える
   */
  const toggleSidebar = () => {
    setIsExpanded((prev) => !prev)
  }

  /**
   * スマホ幅のサイドバーの開閉を切り替える
   */
  const toggleMobileSidebar = () => {
    setIsMobileOpen((prev) => !prev)
  }

  /**
   * item のサブメニューを開く。すでに開いていれば閉じる（開くサブメニューは 1 つだけ）
   */
  const toggleSubmenu = (item: string) => {
    setOpenSubmenu((prev) => (prev === item ? null : item))
  }

  return (
    <SidebarContext.Provider
      value={{
        isExpanded: isMobile ? false : isExpanded,
        isMobileOpen,
        isHovered,
        activeItem,
        openSubmenu,
        toggleSidebar,
        toggleMobileSidebar,
        setIsHovered,
        setActiveItem,
        toggleSubmenu,
      }}
    >
      {children}
    </SidebarContext.Provider>
  )
}
