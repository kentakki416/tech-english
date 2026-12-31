import { ConsoleLogger } from "./console-logger"
import { LOGGER_TYPE } from "./const/logger"
import { PinoLogger } from "./pino-logger"
import { SilentLogger } from "./silent-logger"
import type { Logger, LoggerType } from "./types/logger"
import { WinstonLogger } from "./winston-logger"

/**
 * type に応じたロガーを作る。知らない type なら winston のロガーを作る
 */
const createLogger = (type: LoggerType): Logger => {
  switch (type) {
  case LOGGER_TYPE.CONSOLE:
    return new ConsoleLogger()
  case LOGGER_TYPE.PINO:
    return new PinoLogger()
  case LOGGER_TYPE.SILENT:
    return new SilentLogger()
  case LOGGER_TYPE.WINSTON:
    return new WinstonLogger()
  default:
    return new WinstonLogger()
  }
}

let loggerInstance: Logger | undefined

/**
 * アプリで使うロガーを返す。初回に環境変数 LOGGER_TYPE（既定は pino）で作り、以降は同じロガーを返す
 */
const getLoggerInstance = (): Logger => {
  loggerInstance ??= createLogger((process.env.LOGGER_TYPE || LOGGER_TYPE.PINO) as LoggerType)
  return loggerInstance
}

/**
 * 呼ばれたメソッドを、環境変数 LOGGER_TYPE で選んだロガーに渡すロガー。最初にメソッドが呼ばれるまでロガーを作らない
 */
export const logger: Logger = {
  debug: (message, metadata) => getLoggerInstance().debug(message, metadata),
  error: (message, error, metadata) => getLoggerInstance().error(message, error, metadata),
  info: (message, metadata) => getLoggerInstance().info(message, metadata),
  warn: (message, metadata) => getLoggerInstance().warn(message, metadata),
}
