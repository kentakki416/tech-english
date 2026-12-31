import { forTesting, isTestDatabaseName, overrideTestConnectionEnv, parseConnectionUrl, resolveTestConnection } from "./test-connection"

const { resolveTestDbName, resolveTestRedisDb } = forTesting

const DEV_DATABASE_URL = "postgresql://postgres:password@localhost:5433/tech-english_dev"

const TEST_DATABASE_URL = "postgresql://postgres:password@localhost:5433/tech-english_test"

/**
 * run を呼び、投げたものを返す。投げなければ undefined を返す
 */
const captureThrown = (run: () => void): unknown => {
  try {
    run()
  } catch (error) {
    return error
  }
  return undefined
}

/**
 * vitest はエラーの message・stack と独自のプロパティ（new URL の TypeError なら input）をログに出すので、それらを 1 つの文字列にする
 */
const collectPrintedText = (thrown: unknown): string =>
  Object.getOwnPropertyNames(thrown).map((key) => String(Reflect.get(thrown as object, key))).join("\n")

describe("parseConnectionUrl", () => {
  describe("正常系", () => {
    it("URL として読める値なら URL を返す", () => {
      expect(parseConnectionUrl("postgresql://postgres:password@localhost:5433/tech-english_test", "DATABASE_URL").pathname).toBe("/tech-english_test")
    })
  })

  describe("異常系", () => {
    it.each([
      { connectionUrl: "postgresql://postgres:pa#ss@localhost:5433/tech-english_test", secret: "pa#ss" },
      { connectionUrl: "127.0.0.1:5433/tech-english_test", secret: "127.0.0.1:5433" },
    ])("URL として読めない $connectionUrl なら、値も cause も含めずに throw する", ({ connectionUrl, secret }) => {
      const thrown = captureThrown(() => parseConnectionUrl(connectionUrl, "DATABASE_URL"))

      expect(thrown).toBeInstanceOf(Error)
      expect(collectPrintedText(thrown)).not.toContain(secret)
      expect(Reflect.has(thrown as object, "cause")).toBe(false)
    })
  })
})

describe("isTestDatabaseName", () => {
  describe("正常系", () => {
    it.each(["tech-english_test", "tech-english_grammar_test"])("%s なら true を返す", (name) => {
      expect(isTestDatabaseName(name)).toBe(true)
    })
  })

  describe("異常系", () => {
    it.each(["tech-english_dev", "postgres", "tech-english_dev_test", "tech-english_dev_grammar_test", "tech-english_grammar_dev_test"])(
      "%s なら false を返す",
      (name) => {
        expect(isTestDatabaseName(name)).toBe(false)
      },
    )
  })
})

describe("resolveTestDbName", () => {
  describe("正常系", () => {
    it.each([undefined, ""])("TEST_DB_NAME が %j なら tech-english_test を返す", (testDbName) => {
      expect(resolveTestDbName(testDbName)).toBe("tech-english_test")
    })

    it("_test で終わる名前ならそのまま返す", () => {
      expect(resolveTestDbName("tech-english_grammar_test")).toBe("tech-english_grammar_test")
    })

    it("63 文字ちょうどの名前はそのまま返す", () => {
      const testDbName = `${"a".repeat(58)}_test`

      expect(resolveTestDbName(testDbName)).toBe(testDbName)
    })
  })

  describe("異常系", () => {
    it.each([
      "tech-english_dev",
      "tech-english_test_dev",
      "tech-english_dev_test",
      "tech-english_dev_grammar_test",
      "tech-english_TEST",
      "_test",
      "tech-english_dev?application_name=x_test",
      "postgresql://postgres:password@localhost:5433/tech-english_x_test",
    ])("%s なら throw する", (testDbName) => {
      expect(() => resolveTestDbName(testDbName)).toThrow()
    })

    it("64 文字の名前は、_test で終わっていても throw する", () => {
      expect(() => resolveTestDbName(`${"a".repeat(59)}_test`)).toThrow()
    })
  })
})

describe("resolveTestRedisDb", () => {
  describe("正常系", () => {
    it.each([undefined, ""])("TEST_REDIS_DB が %j なら 1 を返す", (testRedisDb) => {
      expect(resolveTestRedisDb(testRedisDb)).toBe(1)
    })

    it.each([
      ["1", 1],
      ["15", 15],
    ])("%s なら %i を返す", (testRedisDb, expected) => {
      expect(resolveTestRedisDb(testRedisDb)).toBe(expected)
    })
  })

  describe("異常系", () => {
    it.each(["0", "16", "-1", "1.5", "2 ", "two"])("%j なら throw する", (testRedisDb) => {
      expect(() => resolveTestRedisDb(testRedisDb)).toThrow()
    })
  })
})

describe("resolveTestConnection", () => {
  describe("正常系", () => {
    it.each([
      [{}, { databaseUrl: TEST_DATABASE_URL, dbName: "tech-english_test", redisDb: 1, redisUrl: "redis://localhost:6380/1" }],
      [
        { TEST_DB_NAME: "tech-english_test" },
        { databaseUrl: TEST_DATABASE_URL, dbName: "tech-english_test", redisDb: 1, redisUrl: "redis://localhost:6380/1" },
      ],
      [
        { TEST_DB_NAME: "tech-english_test", TEST_REDIS_DB: "1" },
        { databaseUrl: TEST_DATABASE_URL, dbName: "tech-english_test", redisDb: 1, redisUrl: "redis://localhost:6380/1" },
      ],
      [
        { TEST_REDIS_DB: "3" },
        { databaseUrl: TEST_DATABASE_URL, dbName: "tech-english_test", redisDb: 3, redisUrl: "redis://localhost:6380/3" },
      ],
      [
        { TEST_DB_NAME: "tech-english_grammar_test", TEST_REDIS_DB: "2" },
        {
          databaseUrl: "postgresql://postgres:password@localhost:5433/tech-english_grammar_test",
          dbName: "tech-english_grammar_test",
          redisDb: 2,
          redisUrl: "redis://localhost:6380/2",
        },
      ],
    ])("%j なら %j を返す", (env, expected) => {
      expect(resolveTestConnection(env)).toEqual(expected)
    })
  })

  describe("異常系", () => {
    it.each([
      { TEST_DB_NAME: "tech-english_grammar_test" },
      { TEST_DB_NAME: "tech-english_grammar_test", TEST_REDIS_DB: "" },
      { TEST_DB_NAME: "tech-english_grammar_test", TEST_REDIS_DB: "1" },
    ])(
      "TEST_DB_NAME が既定以外で TEST_REDIS_DB が無いか既定の 1 の %j なら throw する",
      (env) => {
        expect(() => resolveTestConnection(env)).toThrow()
      },
    )

    it.each(["localhost:6380", "redis:6380", "http://localhost:6380/0", "127.0.0.1:6380", "redis://:pa#ss@localhost:6380/0"])(
      "REDIS_URL が DB の番号を置き換えられない %s なら throw する",
      (redisUrl) => {
        expect(() => resolveTestConnection({ REDIS_URL: redisUrl })).toThrow()
      },
    )

    it.each([
      "localhost:5433/tech-english_dev",
      "postgresql:tech-english_dev",
      "mysql://root:password@localhost:3306/app",
      "postgresql://:pa#ss@localhost:5433/app",
    ])(
      "DATABASE_URL が DB 名を置き換えられない %s なら throw する",
      (databaseUrl) => {
        expect(() => resolveTestConnection({ DATABASE_URL: databaseUrl })).toThrow()
      },
    )
  })
})

describe("overrideTestConnectionEnv", () => {
  describe("正常系", () => {
    it("TEST_DB_NAME・TEST_REDIS_DB が無ければ、開発用の DATABASE_URL の DB 名と REDIS_URL を tech-english_test と DB 1 に書き換える", () => {
      const env: NodeJS.ProcessEnv = { DATABASE_URL: DEV_DATABASE_URL, REDIS_URL: "redis://localhost:6380" }

      overrideTestConnectionEnv(env)

      expect(env).toEqual({ DATABASE_URL: TEST_DATABASE_URL, REDIS_URL: "redis://localhost:6380/1" })
    })

    it("TEST_DB_NAME・TEST_REDIS_DB があれば、DATABASE_URL の DB 名と REDIS_URL の DB の番号をその値に書き換える", () => {
      const env: NodeJS.ProcessEnv = {
        DATABASE_URL: DEV_DATABASE_URL,
        REDIS_URL: "redis://localhost:6380/0",
        TEST_DB_NAME: "tech-english_grammar_test",
        TEST_REDIS_DB: "3",
      }

      overrideTestConnectionEnv(env)

      expect(env).toEqual({
        DATABASE_URL: "postgresql://postgres:password@localhost:5433/tech-english_grammar_test",
        REDIS_URL: "redis://localhost:6380/3",
        TEST_DB_NAME: "tech-english_grammar_test",
        TEST_REDIS_DB: "3",
      })
    })

    it.each([
      [undefined, TEST_DATABASE_URL],
      [DEV_DATABASE_URL, TEST_DATABASE_URL],
      ["postgres://postgres:password@db.example.com:5432/app?sslmode=require", "postgres://postgres:password@db.example.com:5432/tech-english_test?sslmode=require"],
    ])("DATABASE_URL が %s なら、スキームとクエリを残して DB 名を置き換えた %s に書き換える", (databaseUrl, expected) => {
      const env: NodeJS.ProcessEnv = { DATABASE_URL: databaseUrl }

      overrideTestConnectionEnv(env)

      expect(env.DATABASE_URL).toBe(expected)
    })

    it.each([
      [undefined, "redis://localhost:6380/1"],
      ["redis://localhost:6380", "redis://localhost:6380/1"],
      ["redis://localhost:6380/0", "redis://localhost:6380/1"],
      // ioredis は query の db より pathname の番号を使うので、query は残っても DB 1 に繋がる
      ["redis://localhost:6380/0?db=0", "redis://localhost:6380/1?db=0"],
      ["rediss://localhost:6380/0", "rediss://localhost:6380/1"],
    ])("REDIS_URL が %s なら、スキームを残して DB 1 の %s に書き換える", (redisUrl, expected) => {
      const env: NodeJS.ProcessEnv = { REDIS_URL: redisUrl }

      overrideTestConnectionEnv(env)

      expect(env.REDIS_URL).toBe(expected)
    })
  })

  describe("異常系", () => {
    it("DATABASE_URL が開発用の DB でも、TEST_DB_NAME が _test で終わらなければ throw し、DATABASE_URL を書き換えない", () => {
      const env: NodeJS.ProcessEnv = { DATABASE_URL: DEV_DATABASE_URL, TEST_DB_NAME: "tech-english_dev" }

      expect(() => overrideTestConnectionEnv(env)).toThrow()
      expect(env).toEqual({ DATABASE_URL: DEV_DATABASE_URL, TEST_DB_NAME: "tech-english_dev" })
    })

    it("TEST_DB_NAME を既定以外にして TEST_REDIS_DB が無ければ throw し、REDIS_URL を書き換えない", () => {
      const env: NodeJS.ProcessEnv = { REDIS_URL: "redis://localhost:6380", TEST_DB_NAME: "tech-english_grammar_test" }

      expect(() => overrideTestConnectionEnv(env)).toThrow()
      expect(env).toEqual({ REDIS_URL: "redis://localhost:6380", TEST_DB_NAME: "tech-english_grammar_test" })
    })

    it.each(["localhost:6380", "redis:6380", "http://localhost:6380/0"])(
      "REDIS_URL が DB の番号を置き換えられない %s なら throw し、REDIS_URL を書き換えない",
      (redisUrl) => {
        const env: NodeJS.ProcessEnv = { DATABASE_URL: DEV_DATABASE_URL, REDIS_URL: redisUrl }

        expect(() => overrideTestConnectionEnv(env)).toThrow()
        expect(env).toEqual({ DATABASE_URL: DEV_DATABASE_URL, REDIS_URL: redisUrl })
      },
    )

    it.each(["localhost:5433/tech-english_dev", "mysql://root:password@localhost:3306/app"])(
      "DATABASE_URL が DB 名を置き換えられない %s なら throw し、DATABASE_URL を書き換えない",
      (databaseUrl) => {
        const env: NodeJS.ProcessEnv = { DATABASE_URL: databaseUrl, REDIS_URL: "redis://localhost:6380" }

        expect(() => overrideTestConnectionEnv(env)).toThrow()
        expect(env).toEqual({ DATABASE_URL: databaseUrl, REDIS_URL: "redis://localhost:6380" })
      },
    )

    it.each([
      { databaseUrl: "localhost:5433/tech-english_dev", secret: "localhost:5433" },
      { databaseUrl: "mysql://root:mysql-secret@localhost:3306/app", secret: "mysql-secret" },
      { databaseUrl: "postgresql://postgres:pa#ss@localhost:5433/tech-english_dev", secret: "pa#ss" },
    ])("DATABASE_URL が DB 名を置き換えられない $databaseUrl なら、値も cause も含めずに throw する", ({ databaseUrl, secret }) => {
      const thrown = captureThrown(() => overrideTestConnectionEnv({ DATABASE_URL: databaseUrl }))

      expect(thrown).toBeInstanceOf(Error)
      expect(collectPrintedText(thrown)).not.toContain(secret)
      expect(Reflect.has(thrown as object, "cause")).toBe(false)
    })

    it.each([
      { redisUrl: "127.0.0.1:6380", secret: "127.0.0.1:6380" },
      { redisUrl: "redis://:pa#ss@localhost:6380/0", secret: "pa#ss" },
    ])("REDIS_URL が URL として読めない $redisUrl なら、値も cause も含めずに throw する", ({ redisUrl, secret }) => {
      const thrown = captureThrown(() => overrideTestConnectionEnv({ REDIS_URL: redisUrl }))

      expect(thrown).toBeInstanceOf(Error)
      expect(collectPrintedText(thrown)).not.toContain(secret)
      expect(Reflect.has(thrown as object, "cause")).toBe(false)
    })
  })
})
