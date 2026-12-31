# =============================================================================
# 必須パラメータ
# =============================================================================

variable "name" {
  description = "workload 識別子 (例: tech-english-dev-api / tech-english-dev-worker)。task definition family / service 名 / IAM role 名のベース"
  type        = string
}

variable "cluster_arn" {
  description = "配置先 ECS cluster の ARN (modules/ecs-cluster の出力)"
  type        = string
}

variable "execution_role_arn" {
  description = "Task execution role ARN (modules/ecs-cluster の出力)"
  type        = string
}

variable "image" {
  description = "コンテナイメージ (ECR repo URL : tag)"
  type        = string
}

variable "subnets" {
  description = "task を配置する subnet ID のリスト"
  type        = list(string)
}

variable "security_groups" {
  description = "task に付与する Security Group ID のリスト"
  type        = list(string)
}

# =============================================================================
# Task definition 設定
# =============================================================================

variable "cpu" {
  description = "task の CPU ユニット (256 = 0.25 vCPU)"
  type        = number
  default     = 256
}

variable "memory" {
  description = "task のメモリ (MB)"
  type        = number
  default     = 512
}

variable "command" {
  description = "コンテナ起動コマンドを上書き。null なら Dockerfile の CMD を使用 (migration 等で利用)"
  type        = list(string)
  default     = null
}

variable "container_port" {
  description = "コンテナの listen ポート。null なら portMappings 無し (worker / one-shot 等)"
  type        = number
  default     = null
}

variable "environment" {
  description = "コンテナの環境変数 (非 secret)"
  type        = map(string)
  default     = {}
}

variable "secrets_arn" {
  description = "Secrets Manager の Secret ARN。secret_keys で指定したキーを valueFrom で個別注入"
  type        = string
  default     = null
}

variable "secret_keys" {
  description = "Secret から取り出して環境変数として注入するキーのリスト"
  type        = list(string)
  default     = []
}

variable "additional_secrets" {
  description = "secrets_arn 以外の secret から注入する値。環境変数名 → valueFrom (<secret の ARN>:<キー>::)"
  type        = map(string)
  default     = {}
}

variable "task_role_arn" {
  description = "task 内アプリが AWS API を呼ぶときの role ARN。null なら execution_role_arn と同じ"
  type        = string
  default     = null
}

# =============================================================================
# Service 設定
# =============================================================================

variable "create_service" {
  description = "false なら task definition のみ作って service は作らない (migration 等の one-shot)"
  type        = bool
  default     = true
}

variable "desired_count" {
  description = "service の希望タスク数 (create_service = true のとき有効)"
  type        = number
  default     = 1
}

variable "assign_public_ip" {
  description = "task に public IP を付与するか (private subnet 配置なら false)"
  type        = bool
  default     = false
}

variable "capacity_provider" {
  description = "service を起動する capacity provider (例: FARGATE_SPOT)。null なら launch_type = FARGATE で起動する。cluster 側で関連付けておくこと (ecs-cluster の capacity_providers)"
  type        = string
  default     = null
}

variable "log_retention_in_days" {
  description = "CloudWatch Logs 保持日数"
  type        = number
  default     = 7
}

# =============================================================================
# ALB 連携 (optional)
# =============================================================================

variable "target_group_arn" {
  description = "ALB の target group ARN。指定すると service が target group に登録される (ALB から forward される workload に使う)"
  type        = string
  default     = null
}

# =============================================================================
# Blue/Green デプロイ (optional)
# =============================================================================
# 有効化すると以下が追加で作成される:
#   - SSM パラメータ (deploy approval)
#   - Lambda function (POST_TEST_TRAFFIC_SHIFT 時に承認待機)
#   - IAM roles: lambda 実行 / ECS lifecycle hook / ECS ALB service role
# 詳細は modules/ecs-workload/lambda/deployment_hook.mjs を参照。

variable "enable_blue_green" {
  description = "true で ECS Blue/Green デプロイメントを有効化"
  type        = bool
  default     = false
}

variable "alternate_target_group_arn" {
  description = "Blue/Green の green TG ARN (enable_blue_green = true のとき必須)"
  type        = string
  default     = null
}

variable "production_listener_rule_arn" {
  description = "Blue/Green の production listener rule ARN"
  type        = string
  default     = null
}

variable "test_listener_rule_arn" {
  description = "Blue/Green の test listener rule ARN"
  type        = string
  default     = null
}

variable "bake_time_in_minutes" {
  description = "Blue/Green の bake time (test traffic 切替後の様子見時間)"
  type        = number
  default     = 5
}

# =============================================================================
# OpenTelemetry の Collector のサイドカー (optional)
# =============================================================================
# 設定 (otel-collector.yaml.tftpl) の exporter は debug で、件数を Collector のログに出すだけ。
# 送り先を決めたら、次の順で有効にする:
#   1. otel-collector.yaml.tftpl の exporters と service.pipelines の exporters を、debug から送り先の exporter に替える
#      (書くことは exporters のコメント)
#   2. 送り先の API キーを Secrets Manager に置き、main.tf の Collector のコンテナ (otel_collector_container) にだけ
#      secrets で渡す。テンプレートの中では、templatefile が展開しないよう $${env:<変数名>} と書いて読む。
#      secret の ARN は ecs-cluster の secret_arns_readable に足す
#   3. env の otel_collector の enabled を true にし、traces_sampling_percentage を送り先の課金に合わせて見直す
#      タスクの memory を、Collector が使う memory_limit_mib + 約 50 MiB (既定で約 150 MiB) を足して見直す
#      (api・worker・cron とも今は 512 MB。cpu が 256 なら次は 1024 MB)
#   4. terraform apply の後、cron を次に起動する前 (手で RunTask する前。ecs-schedule-task でスケジュールを足していれば、
#      次の実行の前) に deploy を流す。Terraform が作る task definition のイメージは :latest (deploy は push しない) で、
#      RunTask も ecs-schedule-task のスケジュールも、family を指定して最新の revision で起動するため。
#      api・worker のサービスは task definition の変更を無視するので、Collector つきで動くのは次の deploy から
# 有効にした後、ある Collector が受け取りきれなくなったら、そのサービスの module の呼び出しだけで
# memory_limit_mib を上げ (dev・prd なら merge(local.ecs_common.otel_collector, { memory_limit_mib = 200 }))、
# そのタスクの memory も上げる (持てるトレースの数も同じ比で増える)。memory_limiter が受け取りを断ると、Collector のログに
# "Memory usage is above soft limit. Refusing data." が出る。持てるトレースの数を超えて決める前に捨てた分はログに出ず、
# Collector 自身のメトリクスでだけ数える (送り先に送るときに書くことは exporters のコメント)

variable "otel_collector" {
  description = "true ならアプリの横に OTel の Collector のコンテナを足し、アプリの SDK が localhost:4318 の Collector に送るようにする。environment_name は deployment.environment.name に入れる環境名 (enabled のとき必須)、traces_sampling_percentage はエラーを含まないトレースを残す割合 (0〜100)、memory_limit_mib は Collector の memory_limiter の上限 (プロセスはこれより約 50 MiB 多く使う)"
  type = object({
    enabled                    = bool
    environment_name           = optional(string)
    traces_sampling_percentage = optional(number, 100)
    memory_limit_mib           = optional(number, 100)
  })
  default = { enabled = false }

  validation {
    condition     = !var.otel_collector.enabled || var.otel_collector.environment_name != null
    error_message = "otel_collector.enabled が true のときは environment_name を渡す"
  }

  validation {
    condition     = var.otel_collector.traces_sampling_percentage >= 0 && var.otel_collector.traces_sampling_percentage <= 100
    error_message = "otel_collector.traces_sampling_percentage は 0 以上 100 以下にする"
  }

  /** 持てるトレースの数を決めた計測が 100 MiB のため、それより下げない */
  validation {
    condition     = var.otel_collector.memory_limit_mib >= 100 && floor(var.otel_collector.memory_limit_mib) == var.otel_collector.memory_limit_mib
    error_message = "otel_collector.memory_limit_mib は 100 以上の整数にする"
  }
}

variable "tags" {
  type    = map(string)
  default = {}
}
