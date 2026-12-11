import { Metadata } from "next"
import React from "react"

import Calendar from "@/components/demo/calendar/Calendar"
import PageBreadcrumb from "@/components/layout/PageBreadCrumb"

export const metadata: Metadata = {
  title: "Calendar",
}
/**
 * TailAdmin のデモのカレンダー（Calendar）を表示する
 */
export default function page() {
  return (
    <div>
      <PageBreadcrumb pageTitle="Calendar" />
      <Calendar />
    </div>
  )
}
