import { resolveTestDbName } from "../test/test-connection"

process.stdout.write(resolveTestDbName(process.env.TEST_DB_NAME))
