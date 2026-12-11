"use client"
import React from "react"

import ComponentCard from "@/components/layout/ComponentCard"
import FileInput from "@/components/ui/form/FileInput"
import Label from "@/components/ui/form/Label"

/**
 * ファイルを選ぶ欄の見本。選んだファイルの名前をログに出す
 */
export default function FileInputExample() {
  /**
   * 選んだ最初のファイルの名前をログに出す。選ばれていなければ何もしない
   */
  const logSelectedFileName = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      console.log("Selected file:", file.name)
    }
  }

  return (
    <ComponentCard title="File Input">
      <div>
        <Label>Upload file</Label>
        <FileInput onChange={logSelectedFileName} className="" />
      </div>
    </ComponentCard>
  )
}
