"use client"
import React, { useState } from "react"

import ComponentCard from "@/components/layout/ComponentCard"
import Input from "@/components/ui/form/InputField"
import Label from "@/components/ui/form/Label"

/**
 * 入力欄の状態（エラー・成功・押せない）の見本。メールアドレスの欄は、入力するたびに形を確かめて、エラーか成功の見た目にする
 */
export default function InputStates() {
  const [email, setEmail] = useState("")
  const [error, setError] = useState(false)

  /**
   * value がメールアドレスの形かを確かめ、形でなければエラーの状態にし、形ならエラーを消す。形なら true を返す
   */
  const validateEmail = (value: string) => {
    const isValidEmail =
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(value)
    setError(!isValidEmail)
    return isValidEmail
  }

  /**
   * 入力したメールアドレスを覚え、メールアドレスの形かを確かめる
   */
  const changeEmail = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value
    setEmail(value)
    validateEmail(value)
  }
  return (
    <ComponentCard
      title="Input States"
      desc="Validation styles for error, success and disabled states on form controls."
    >
      <div className="space-y-5 sm:space-y-6">
        <div>
          <Label>Email</Label>
          <Input
            type="email"
            defaultValue={email}
            error={error}
            onChange={changeEmail}
            placeholder="Enter your email"
            hint={error ? "This is an invalid email address." : ""}
          />
        </div>

        <div>
          <Label>Email</Label>
          <Input
            type="email"
            defaultValue={email}
            success={!error}
            onChange={changeEmail}
            placeholder="Enter your email"
            hint={!error ? "Valid email!" : ""}
          />
        </div>

        <div>
          <Label>Email</Label>
          <Input
            type="text"
            defaultValue="disabled@example.com"
            disabled={true}
            placeholder="Disabled email"
            hint="This field is disabled."
          />
        </div>
      </div>
    </ComponentCard>
  )
}
