"use client"

import React, { createContext, useState, useContext, useEffect } from "react"

type Theme = "light" | "dark"

type ThemeContextType = {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

/**
 * 画面のテーマ（light / dark）と切り替える操作を子に渡す。テーマは localStorage の theme に保存して次に開いたときも使い、
 * dark のときは html 要素に dark のクラスを付ける
 */
export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window !== "undefined") {
      const savedTheme = localStorage.getItem("theme") as Theme | null
      return savedTheme || "light"
    }
    return "light"
  })
  const isInitializedRef = React.useRef(false)

  useEffect(() => {
    isInitializedRef.current = true
  }, [])

  useEffect(() => {
    if (!isInitializedRef.current) {
      isInitializedRef.current = true
    }
    localStorage.setItem("theme", theme)
    if (theme === "dark") {
      document.documentElement.classList.add("dark")
    } else {
      document.documentElement.classList.remove("dark")
    }
  }, [theme])

  /**
   * light と dark を切り替える
   */
  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === "light" ? "dark" : "light"))
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

/**
 * ThemeProvider が渡すテーマと切り替える操作を返す。ThemeProvider の外で呼ぶと例外を投げる
 */
export const useTheme = () => {
  const context = useContext(ThemeContext)
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider")
  }
  return context
}
