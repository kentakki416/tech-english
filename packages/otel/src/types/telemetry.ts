export type TelemetryLogLevel = "debug" | "error" | "info" | "warn"

export type StartTelemetryOptions = {
  /**
   * `OTEL_EXPORTER_OTLP_ENDPOINT` の値。起動するかの判定（無いか空文字なら起動しない）にだけ使い、送り先は SDK が env から読む
   */
  endpoint: string | undefined
  /**
   * OTLP で送るログの最低のレベル。stdout に出すログには効かない
   */
  exportLogLevel: TelemetryLogLevel
  sdkDisabled: boolean
  serviceName: string
  /**
   * resource の `service.version` に入れる値。無いか空文字なら付けない
   */
  serviceVersion: string | undefined
}
