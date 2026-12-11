"use client"
import React from "react"

import ComponentCard from "@/components/layout/ComponentCard"
import Switch from "@/components/ui/form/Switch"

/**
 * スイッチの見本。入・切が変わるたびにログに出す
 */
export default function ToggleSwitch() {
  /**
   * スイッチの入・切をログに出す
   */
  const logSwitchState = (checked: boolean) => {
    console.log("Switch is now:", checked ? "ON" : "OFF")
  }
  return (
    <ComponentCard title="Toggle switch input">
      <div className="flex gap-4">
        <Switch
          label="Default"
          defaultChecked={true}
          onChange={logSwitchState}
        />
        <Switch
          label="Checked"
          defaultChecked={true}
          onChange={logSwitchState}
        />
        <Switch label="Disabled" disabled={true} />
      </div>{" "}
      <div className="flex gap-4">
        <Switch
          label="Default"
          defaultChecked={true}
          onChange={logSwitchState}
          color="gray"
        />
        <Switch
          label="Checked"
          defaultChecked={true}
          onChange={logSwitchState}
          color="gray"
        />
        <Switch label="Disabled" disabled={true} color="gray" />
      </div>
    </ComponentCard>
  )
}
