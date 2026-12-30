import { describe, expect, it } from "vitest"

import { convertThrownValueToError } from "../src/error-message"

describe("convertThrownValueToError", () => {
  it("Error はそのまま返す", () => {
    const error = new TypeError("boom")

    expect(convertThrownValueToError(error)).toBe(error)
  })

  it.each([
    { expectedMessage: "redis connection lost", label: "文字列", thrownValue: "redis connection lost" },
    { expectedMessage: "undefined", label: "undefined", thrownValue: undefined },
    { expectedMessage: "42", label: "数値", thrownValue: 42 },
  ])("Error でない値（$label）は、String にした値をメッセージに持つ Error にする", ({ expectedMessage, thrownValue }) => {
    const error = convertThrownValueToError(thrownValue)

    expect(error).toBeInstanceOf(Error)
    expect(error.message).toBe(expectedMessage)
  })

  it("String にすると投げる値（toString を持たないオブジェクト）でも投げずに、固定の文言の Error にする", () => {
    const error = convertThrownValueToError(Object.create(null))

    expect(error).toBeInstanceOf(Error)
    expect(error.message).toBe("Thrown value could not be converted to a string")
  })
})
