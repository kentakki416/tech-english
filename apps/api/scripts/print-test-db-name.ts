import { resolveTestConnection } from "../test/test-connection"

process.stdout.write(resolveTestConnection(process.env).dbName)
