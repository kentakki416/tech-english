import { IORedisInstrumentation } from "@opentelemetry/instrumentation-ioredis"

import { forTesting } from "../src/node-sdk"

const { createInstrumentations } = forTesting

describe("createInstrumentations", () => {
  it("Redis の span には、コマンドの引数を残さず名前だけを残す", () => {
    const instrumentations = createInstrumentations()
    /**
     * 作った時点で計装が有効になり、このファイルで後から読み込むモジュールにも掛かるので、すぐ止める
     */
    instrumentations.forEach((instrumentation) => instrumentation.disable())
    const ioredisInstrumentation = instrumentations.find(
      (instrumentation): instrumentation is IORedisInstrumentation => instrumentation instanceof IORedisInstrumentation,
    )
    const serializeRedisCommand = ioredisInstrumentation?.getConfig().dbStatementSerializer

    expect(serializeRedisCommand?.("evalsha", ["script-sha", "1", "bull:track-event:1", "{\"events\":[{\"name\":\"passage_answered\"}]}"])).toBe("evalsha")
    expect(serializeRedisCommand?.("get", ["refresh_token:jti"])).toBe("get")
    expect(serializeRedisCommand?.("auth", ["password"])).toBe("auth")
  })
})
