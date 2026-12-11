import { Metadata } from "next"
import React from "react"

import CheckboxComponents from "@/components/demo/example/form-elements/CheckboxComponents"
import DefaultInputs from "@/components/demo/example/form-elements/DefaultInputs"
import DropzoneComponent from "@/components/demo/example/form-elements/DropZone"
import FileInputExample from "@/components/demo/example/form-elements/FileInputExample"
import InputGroup from "@/components/demo/example/form-elements/InputGroup"
import InputStates from "@/components/demo/example/form-elements/InputStates"
import RadioButtons from "@/components/demo/example/form-elements/RadioButtons"
import SelectInputs from "@/components/demo/example/form-elements/SelectInputs"
import TextAreaInput from "@/components/demo/example/form-elements/TextAreaInput"
import ToggleSwitch from "@/components/demo/example/form-elements/ToggleSwitch"
import PageBreadcrumb from "@/components/layout/PageBreadCrumb"

export const metadata: Metadata = {
  title: "Form Elements",
}

/**
 * TailAdmin のデモのフォームの部品（入力欄・セレクト・テキストエリア・チェックボックス・ラジオ・トグル・ファイル）を並べて表示する
 */
export default function FormElements() {
  return (
    <div>
      <PageBreadcrumb pageTitle="From Elements" />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <DefaultInputs />
          <SelectInputs />
          <TextAreaInput />
          <InputStates />
        </div>
        <div className="space-y-6">
          <InputGroup />
          <FileInputExample />
          <CheckboxComponents />
          <RadioButtons />
          <ToggleSwitch />
          <DropzoneComponent />
        </div>
      </div>
    </div>
  )
}
