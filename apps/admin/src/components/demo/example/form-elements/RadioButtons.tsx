"use client"
import React, { useState } from "react"

import ComponentCard from "@/components/layout/ComponentCard"
import Radio from "@/components/ui/form/Radio"

/**
 * ラジオボタンの見本。3 つの選択肢（1 つは押せない）から 1 つを選ぶ
 */
export default function RadioButtons() {
  const [selectedValue, setSelectedValue] = useState<string>("option2")

  /**
   * 選んだ選択肢を覚える
   */
  const selectRadioValue = (value: string) => {
    setSelectedValue(value)
  }
  return (
    <ComponentCard title="Radio Buttons">
      <div className="flex flex-wrap items-center gap-8">
        <Radio
          id="radio1"
          name="group1"
          value="option1"
          checked={selectedValue === "option1"}
          onChange={selectRadioValue}
          label="Default"
        />
        <Radio
          id="radio2"
          name="group1"
          value="option2"
          checked={selectedValue === "option2"}
          onChange={selectRadioValue}
          label="Selected"
        />
        <Radio
          id="radio3"
          name="group1"
          value="option3"
          checked={selectedValue === "option3"}
          onChange={selectRadioValue}
          label="Disabled"
          disabled={true}
        />
      </div>
    </ComponentCard>
  )
}
