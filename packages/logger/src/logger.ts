import { ConsoleLogger } from "./console-logger"
import { LOGGER_TYPE, type LoggerType } from "./const"
import type { ILogger } from "./interface"
import { PinoLogger } from "./pino-logger"
import { SilentLogger } from "./silent-logger"
import { WinstonLogger } from "./winston-logger"

/**
 * type のロガーを作る（console・pino・silent・winston。知らない type は winston）
 */
const createLogger = (type: LoggerType): ILogger => {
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

let loggerInstance: ILogger | undefined

/**
 * アプリで使うロガーを返す。初回に環境変数 LOGGER_TYPE（既定は pino）で作り、以降は同じロガーを返す
 */
const getLoggerInstance = (): ILogger => {
  loggerInstance ??= createLogger((process.env.LOGGER_TYPE || LOGGER_TYPE.PINO) as LoggerType)
  return loggerInstance
}

/**
 * アプリで使うロガー。メソッドを呼んだときに、環境変数 LOGGER_TYPE のロガーに渡す。最初にメソッドが呼ばれるまでロガーを作らない
 */
export const logger: ILogger = {
  debug: (message, metadata) => getLoggerInstance().debug(message, metadata),
  error: (message, error, metadata) => getLoggerInstance().error(message, error, metadata),
  info: (message, metadata) => getLoggerInstance().info(message, metadata),
  warn: (message, metadata) => getLoggerInstance().warn(message, metadata),
}
