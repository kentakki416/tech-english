export { createDrizzleClient } from "./drizzle/client"
export type { DrizzleClient, DrizzleClientConfig, DrizzleTransaction } from "./drizzle/client"
export * from "./drizzle/schema"

// Repository が使うクエリ演算子も、ここから export する。app が drizzle-orm を別に依存に持つと、
// peer dependency の解決次第で packages/db と別のインスタンスになり、テーブル定義と演算子の型が合わなくなるため
export {
  and,
  asc,
  count,
  countDistinct,
  desc,
  eq,
  exists,
  gt,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  max,
  ne,
  notExists,
  notInArray,
  notLike,
  or,
  sql,
} from "drizzle-orm"
export type { SQL } from "drizzle-orm"
