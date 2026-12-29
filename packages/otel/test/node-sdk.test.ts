import { IORedisInstrumentation } from "@opentelemetry/instrumentation-ioredis"

import { forTesting } from "../src/node-sdk"

const { createInstrumentations, createResource } = forTesting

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

describe("createResource", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("serviceVersion があれば、service.version に入れる", () => {
    const resource = createResource("abc123def456")

    expect(resource.attributes["service.version"]).toBe("abc123def456")
  })

  it.each([undefined, ""])("serviceVersion が %j なら、service.version を付けない", (serviceVersion) => {
    const resource = createResource(serviceVersion)

    expect(resource.attributes).not.toHaveProperty("service.version")
  })

  it("OTEL_RESOURCE_ATTRIBUTES に service.version があれば、serviceVersion ではなくそちらを使う", () => {
    vi.stubEnv("OTEL_RESOURCE_ATTRIBUTES", "service.version=from-env")

    const resource = createResource("abc123def456")

    expect(resource.attributes["service.version"]).toBe("from-env")
  })
})
