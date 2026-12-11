"use client"
import { useState, useCallback } from "react"

/**
 * モーダルが開いているか（isOpen）と、開く・閉じる・開閉を切り替える関数を返す。initialState は最初に開いておくか
 */
export const useModal = (initialState: boolean = false) => {
  const [isOpen, setIsOpen] = useState(initialState)

  /**
   * モーダルを開く（isOpen を true にする）
   */
  const openModal = useCallback(() => setIsOpen(true), [])
  /**
   * モーダルを閉じる（isOpen を false にする）
   */
  const closeModal = useCallback(() => setIsOpen(false), [])
  /**
   * 開いていれば閉じ、閉じていれば開く
   */
  const toggleModal = useCallback(() => setIsOpen((prev) => !prev), [])

  return { isOpen, openModal, closeModal, toggleModal }
}
