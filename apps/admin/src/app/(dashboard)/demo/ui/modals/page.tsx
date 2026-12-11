import { Metadata } from "next"
import React from "react"

import DefaultModal from "@/components/demo/example/ModalExample/DefaultModal"
import FormInModal from "@/components/demo/example/ModalExample/FormInModal"
import FullScreenModal from "@/components/demo/example/ModalExample/FullScreenModal"
import ModalBasedAlerts from "@/components/demo/example/ModalExample/ModalBasedAlerts"
import VerticallyCenteredModal from "@/components/demo/example/ModalExample/VerticallyCenteredModal"
import PageBreadcrumb from "@/components/layout/PageBreadCrumb"

export const metadata: Metadata = {
  title: "Modals",
}

/**
 * TailAdmin のデモのモーダル（通常・中央寄せ・フォーム入り・全画面・お知らせ）を、開くボタンとともに並べて表示する
 */
export default function Modals() {
  return (
    <div>
      <PageBreadcrumb pageTitle="Modals" />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2 xl:gap-6">
        <DefaultModal />
        <VerticallyCenteredModal />
        <FormInModal />
        <FullScreenModal />
        <ModalBasedAlerts />
      </div>
    </div>
  )
}
