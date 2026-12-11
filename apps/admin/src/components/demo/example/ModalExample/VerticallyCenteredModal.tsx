"use client"
import React from "react"

import ComponentCard from "@/components/layout/ComponentCard"
import Button from "@/components/ui/button/Button"
import { Modal } from "@/components/ui/modal"
import { useModal } from "@/hooks/useModal"

/**
 * 画面の中央に出すダイアログの見本。ボタンで開き、「Save Changes」でログを出して閉じる
 */
export default function VerticallyCenteredModal() {
  const { isOpen, openModal, closeModal } = useModal()
  /**
   * 保存の代わりにログを出して、ダイアログを閉じる
   */
  const logSaveAndCloseModal = () => {
    console.log("Saving changes...")
    closeModal()
  }
  return (
    <ComponentCard title="Vertically Centered Modal">
      <Button size="sm" onClick={openModal}>
        Open Modal
      </Button>
      <Modal
        isOpen={isOpen}
        onClose={closeModal}
        showCloseButton={false}
        className="max-w-[507px] p-6 lg:p-10"
      >
        <div className="text-center">
          <h4 className="mb-2 text-2xl font-semibold text-gray-800 dark:text-white/90 sm:text-title-sm">
            All Done! Success Confirmed
          </h4>
          <p className="text-sm leading-6 text-gray-500 dark:text-gray-400">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit.
            Pellentesque euismod est quis mauris lacinia pharetra.
          </p>

          <div className="flex items-center justify-center w-full gap-3 mt-8">
            <Button size="sm" variant="outline" onClick={closeModal}>
              Close
            </Button>
            <Button size="sm" onClick={logSaveAndCloseModal}>
              Save Changes
            </Button>
          </div>
        </div>
      </Modal>
    </ComponentCard>
  )
}
