"use client"
import React, { useState } from "react"

import ComponentCard from "@/components/layout/ComponentCard"
import Label from "@/components/ui/form/Label"
import MultiSelect from "@/components/ui/form/MultiSelect"
import Select from "@/components/ui/form/Select"
import { ChevronDownIcon } from "@/icons"

/**
 * 選択の欄の見本。1 つを選ぶ欄（選んだ値はログに出す）と、複数を選ぶ欄を並べる
 */
export default function SelectInputs() {
  const options = [
    { value: "marketing", label: "Marketing" },
    { value: "template", label: "Template" },
    { value: "development", label: "Development" },
  ]

  const [selectedValues, setSelectedValues] = useState<string[]>([])

  /**
   * 選んだ値をログに出す
   */
  const logSelectedValue = (value: string) => {
    console.log("Selected value:", value)
  }

  const multiOptions = [
    { value: "1", text: "Option 1", selected: false },
    { value: "2", text: "Option 2", selected: false },
    { value: "3", text: "Option 3", selected: false },
    { value: "4", text: "Option 4", selected: false },
    { value: "5", text: "Option 5", selected: false },
  ]

  return (
    <ComponentCard title="Select Inputs">
      <div className="space-y-6">
        <div>
          <Label>Select Input</Label>
          <div className="relative">
            <Select
              options={options}
              placeholder="Select Option"
              onChange={logSelectedValue}
              className="dark:bg-gray-900"
            />
            <span className="absolute text-gray-500 -translate-y-1/2 pointer-events-none right-3 top-1/2 dark:text-gray-400">
              <ChevronDownIcon />
            </span>
          </div>
        </div>
        <div className="relative">
          <MultiSelect
            label="Multiple Select Options"
            options={multiOptions}
            defaultSelected={["1", "3"]}
            onChange={(values) => setSelectedValues(values)}
          />
          <p className="sr-only">
            Selected Values: {selectedValues.join(", ")}
          </p>
        </div>
      </div>
    </ComponentCard>
  )
}
