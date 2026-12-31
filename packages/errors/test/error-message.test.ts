import { convertThrownValueToError } from "../src/error-message"

/**
 * 取り消した Proxy を返す。instanceof で調べても String にしても TypeError を投げる
 */
const createRevokedProxy = (): object => {
  const { proxy, revoke } = Proxy.revocable({}, {})
  revoke()
  return proxy
}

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

  it.each([
    { label: "toString を持たないオブジェクト", thrownValue: Object.create(null) },
    { label: "取り消した Proxy", thrownValue: createRevokedProxy() },
  ])("Error かを調べるか String にすると投げる値（$label）でも投げずに、固定の文言の Error にする", ({ thrownValue }) => {
    const error = convertThrownValueToError(thrownValue)

    expect(error).toBeInstanceOf(Error)
    expect(error.message).toBe("Thrown value could not be converted to a string")
  })
})
