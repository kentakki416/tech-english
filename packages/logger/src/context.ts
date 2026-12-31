import { AsyncLocalStorage } from "async_hooks"

import type { LogContext } from "./types/logger"

export const logContext = new AsyncLocalStorage<LogContext>()
