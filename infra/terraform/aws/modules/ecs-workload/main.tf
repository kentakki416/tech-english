data "aws_region" "current" {}

# =============================================================================
# CloudWatch Log Group (per-workload)
# =============================================================================

resource "aws_cloudwatch_log_group" "this" {
  name              = "/ecs/${var.name}"
  retention_in_days = var.log_retention_in_days
  tags              = var.tags
}

# =============================================================================
# ECS Task Definition
# =============================================================================
# - secrets[] は Secrets Manager の特定キーを valueFrom: <arn>:KEY:: で個別注入
# - portMappings は container_port が指定されたときのみ
# - command は与えられたら Dockerfile の CMD を上書き
# - deploy(CD) は describe-task-definition で latest を取って image を SHA に差し替えて
#   別リビジョンとして再 register する設計。
# - terraform applyでtask-definition(latest参照)が新しく作られても、ecs-service側のignore_chagesにより、
#   実行コンテナは変わらない
# - アプリのコンテナは containerDefinitions[0] に置く。deploy の workflow が [0] を読むため
#   (cron の image の差し替えと、min の worker の secret のキーの確認)

locals {
  otel_collector_container_name = "otel-collector"
  otel_collector_image          = "ghcr.io/open-telemetry/opentelemetry-collector-releases/opentelemetry-collector-contrib:0.167.0"
  /** Collector が OTLP（HTTP）を待つアドレス。同じタスクのアプリだけが送れるよう、タスクの外からは届かない localhost で待つ */
  otel_collector_otlp_http_endpoint = "localhost:4318"
  /**
   * tail_sampling が持てるトレースの数。12 span のトレースを 1000 持たせても memory_limiter の上限 100 MiB を超えずに
   * 受け取り続けられたので、上限に比例させる
   */
  otel_collector_num_traces = var.otel_collector.memory_limit_mib * 10

  /** 送り先に出す前に Collector で伏せる値の正規表現（RE2） */
  otel_collector_blocked_value_patterns = [
    /** email。HTTP の計装は url.query の @ を %40 にする */
    "[A-Za-z0-9._%+-]+(?:@|%40)[A-Za-z0-9.-]+\\.[A-Za-z]{2,}",
    /** JWT */
    "eyJ[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]*",
    /** Bearer トークン */
    "(?i)bearer\\s+[A-Za-z0-9._~+/=-]+",
    /** カード番号（Visa・Mastercard・Amex・JCB・Diners・Discover）。RE2 では Luhn の検査ができないので、先頭の数字と桁数で絞る */
    "\\b(?:4[0-9]{15}(?:[0-9]{3})?|5[1-5][0-9]{14}|2(?:22[1-9]|2[3-9][0-9]|[3-6][0-9]{2}|7[01][0-9]|720)[0-9]{12}|3[47][0-9]{13}|35(?:2[89]|[3-8][0-9])[0-9]{12}|3(?:0[0-5]|[68][0-9])[0-9]{11}|6(?:011|5[0-9]{2}|4[4-9][0-9])[0-9]{12})\\b",
  ]

  /** OTEL_TRACES_SAMPLER は渡さず、SDK では間引かない。エラーのトレースを残すため、間引くのは Collector の tail_sampling */
  otel_app_environment = var.otel_collector.enabled ? {
    OTEL_EXPORTER_OTLP_ENDPOINT = "http://${local.otel_collector_otlp_http_endpoint}"
    OTEL_LOG_LEVEL              = "warn"
    OTEL_RESOURCE_ATTRIBUTES    = "deployment.environment.name=${var.otel_collector.environment_name}"
  } : {}

  app_container = merge(
    {
      name      = var.name
      image     = var.image
      essential = true

      environment = [
        for k, v in merge(var.environment, local.otel_app_environment) : { name = k, value = v }
      ]

      secrets = concat(
        var.secrets_arn != null ? [
          for k in var.secret_keys : {
            name      = k
            valueFrom = "${var.secrets_arn}:${k}::"
          }
        ] : [],
        [for k, v in var.additional_secrets : { name = k, valueFrom = v }],
      )

      logConfiguration = {
        logDriver = "awslogs"
        options = {
          awslogs-group         = aws_cloudwatch_log_group.this.name
          awslogs-region        = data.aws_region.current.id
          awslogs-stream-prefix = "ecs"
        }
      }
    },
    var.container_port != null ? {
      portMappings = [{
        containerPort = var.container_port
        protocol      = "tcp"
      }]
    } : {},
    var.command != null ? { command = var.command } : {},
    /**
     * HEALTHY ではなく START を待つのは、contrib のイメージにシェルが無く、ヘルスチェックのコマンドを書けないため。
     * ECS は起動と逆の順に止めるので、アプリが先に止まり、アプリが最後に送った分を受け取ってから Collector が止まる
     */
    var.otel_collector.enabled ? {
      dependsOn = [{
        containerName = local.otel_collector_container_name
        condition     = "START"
      }]
    } : {},
  )

  /** Collector が止まっても、アプリは送るのに失敗するだけで動き続ける（essential = false） */
  otel_collector_container = {
    name      = local.otel_collector_container_name
    image     = local.otel_collector_image
    essential = false
    command   = ["--config=env:OTEL_COLLECTOR_CONFIG"]

    environment = [
      /** memory_limiter の README が勧める、memory_limiter の上限の 80% */
      {
        name  = "GOMEMLIMIT"
        value = "${floor(var.otel_collector.memory_limit_mib * 0.8)}MiB"
      },
      {
        name = "OTEL_COLLECTOR_CONFIG"
        value = templatefile("${path.module}/otel-collector.yaml.tftpl", {
          blocked_value_patterns     = local.otel_collector_blocked_value_patterns
          memory_limit_mib           = var.otel_collector.memory_limit_mib
          num_traces                 = local.otel_collector_num_traces
          otlp_http_endpoint         = local.otel_collector_otlp_http_endpoint
          traces_sampling_percentage = var.otel_collector.traces_sampling_percentage
        })
      },
    ]

    /** 落ちたら、タスクを入れ替えずにこのコンテナだけを起こし直す。タスクを止めたとき（SIGTERM）の終了コード 0 では起こし直さない */
    restartPolicy = {
      enabled          = true
      ignoredExitCodes = [0]
    }

    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = aws_cloudwatch_log_group.this.name
        awslogs-region        = data.aws_region.current.id
        awslogs-stream-prefix = local.otel_collector_container_name
      }
    }
  }
}

resource "aws_ecs_task_definition" "this" {
  family                   = var.name
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = tostring(var.cpu)
  memory                   = tostring(var.memory)
  execution_role_arn       = var.execution_role_arn
  task_role_arn            = var.task_role_arn != null ? var.task_role_arn : var.execution_role_arn

  container_definitions = jsonencode(concat(
    [local.app_container],
    var.otel_collector.enabled ? [local.otel_collector_container] : [],
  ))

  tags = var.tags
}

# =============================================================================
# ECS Service (create_service = true のとき)
# =============================================================================

/**
 * service create / replace 時に最新の task_definition revision を解決するための data source。
 * Terraform 側の aws_ecs_task_definition.this は state 上 rev:N のまま固定されるが、
 * CI が deploy のたびに register-task-definition で新リビジョンを積む。その結果、
 * service を replace するとき HCL 側参照 (rev:N) で作ってしまい古い image に巻き戻ってしまう。
 * data source 経由で family の最新 active revision を都度引き直すことでこの巻き戻りを防ぐ。
 *
 * depends_on で aws_ecs_task_definition.this の create を待ち、初回 apply でも最新を返す。
 */
data "aws_ecs_task_definition" "current" {
  count = var.create_service ? 1 : 0

  task_definition = aws_ecs_task_definition.this.family

  depends_on = [aws_ecs_task_definition.this]
}

resource "aws_ecs_service" "this" {
  count = var.create_service ? 1 : 0

  name            = var.name
  cluster         = var.cluster_arn
  task_definition = data.aws_ecs_task_definition.current[0].arn
  desired_count   = var.desired_count

  # launch_type と capacity_provider_strategy は同時に指定できない。
  # capacity_provider が null (既定) なら従来どおり launch_type = FARGATE で起動する。
  launch_type = var.capacity_provider == null ? "FARGATE" : null

  dynamic "capacity_provider_strategy" {
    for_each = var.capacity_provider == null ? [] : [var.capacity_provider]
    content {
      capacity_provider = capacity_provider_strategy.value
      weight            = 1
    }
  }

  network_configuration {
    subnets          = var.subnets
    security_groups  = var.security_groups
    assign_public_ip = var.assign_public_ip
  }

  # 通常モード (Blue/Green 無効) の ALB 連携
  dynamic "load_balancer" {
    for_each = !var.enable_blue_green && var.target_group_arn != null ? [1] : []
    content {
      target_group_arn = var.target_group_arn
      container_name   = var.name
      container_port   = var.container_port
    }
  }

  # Blue/Green モードの ALB 連携 (advanced_configuration 込み)
  dynamic "load_balancer" {
    for_each = var.enable_blue_green && var.target_group_arn != null ? [1] : []
    content {
      target_group_arn = var.target_group_arn
      container_name   = var.name
      container_port   = var.container_port

      advanced_configuration {
        alternate_target_group_arn = var.alternate_target_group_arn
        production_listener_rule   = var.production_listener_rule_arn # ユーザートラフィック用のリスナーarn
        test_listener_rule         = var.test_listener_rule_arn       # 車内確認トラフィック用のリスナーarn
        role_arn                   = aws_iam_role.ecs_alb_service[0].arn
      }
    }
  }

  # Blue/Green デプロイメント設定
  dynamic "deployment_configuration" {
    for_each = var.enable_blue_green ? [1] : []
    content {
      strategy             = "BLUE_GREEN"
      bake_time_in_minutes = var.bake_time_in_minutes

      lifecycle_hook {
        hook_target_arn  = aws_lambda_function.deployment_hook[0].arn
        lifecycle_stages = ["POST_TEST_TRAFFIC_SHIFT"]
        role_arn         = aws_iam_role.ecs_lifecycle_hook[0].arn
      }
    }
  }

  # 通常モードのローリング更新レンジ (Blue/Green 時は AWS 側で別管理)
  deployment_minimum_healthy_percent = var.enable_blue_green ? null : 50
  deployment_maximum_percent         = var.enable_blue_green ? null : 200

  # 壊れたtask definitionの無限リトライを防止
  dynamic "deployment_circuit_breaker" {
    for_each = var.enable_blue_green ? [] : [1] # blue/greenデプロイ時には不要なせって
    content {
      enable   = true # 1０回リトライしたらfail扱いにする
      rollback = true # failになったら正常に稼働していたリビジョンにロールバックする
    }
  }

  tags = var.tags

  /**
   * CI が deploy 時に register-task-definition で新リビジョンを作って update-service するため、
   * Terraform はその後の task_definition pointer を巻き戻さない。
   * Terraform 側で task definition の中身を変更した場合は、次回 CI デプロイ時に最新リビジョンを
   * ベースに新リビジョンが作られて service に反映される。
   */
  lifecycle {
    ignore_changes = [task_definition]
  }
}

# =============================================================================
# Blue/Green: ALB Service Role (ECS がターゲットグループを操作するため)
# =============================================================================

data "aws_iam_policy" "ecs_infrastructure_lb" {
  count = var.enable_blue_green ? 1 : 0
  name  = "AmazonECSInfrastructureRolePolicyForLoadBalancers"
}

data "aws_iam_policy_document" "ecs_alb_service_trust" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["ecs.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "ecs_alb_service" {
  count = var.enable_blue_green ? 1 : 0

  name               = "${var.name}-alb-service-role"
  assume_role_policy = data.aws_iam_policy_document.ecs_alb_service_trust.json

  tags = var.tags
}

resource "aws_iam_role_policy_attachment" "ecs_alb_service" {
  count      = var.enable_blue_green ? 1 : 0
  role       = aws_iam_role.ecs_alb_service[0].name
  policy_arn = data.aws_iam_policy.ecs_infrastructure_lb[0].arn
}

# =============================================================================
# Blue/Green: SSM Parameter (deploy approval flag)
# =============================================================================
# 承認: aws ssm put-parameter --name "<param>" --value "approved" --overwrite
# 拒否: aws ssm put-parameter --name "<param>" --value "rejected" --overwrite

resource "aws_ssm_parameter" "deploy_approval" {
  count = var.enable_blue_green ? 1 : 0

  name  = "/${var.name}/deploy/approval"
  type  = "String"
  value = "pending"

  lifecycle {
    ignore_changes = [value]
  }

  tags = var.tags
}

# =============================================================================
# Blue/Green: Lambda function (POST_TEST_TRAFFIC_SHIFT 時に承認を待つ)
# =============================================================================

data "archive_file" "deployment_hook" {
  count       = var.enable_blue_green ? 1 : 0
  type        = "zip"
  source_file = "${path.module}/lambda/deployment_hook.mjs"
  output_path = "${path.module}/lambda/deployment_hook.zip"
}

data "aws_iam_policy" "lambda_basic_execution" {
  count = var.enable_blue_green ? 1 : 0
  name  = "AWSLambdaBasicExecutionRole"
}

data "aws_iam_policy_document" "lambda_deployment_hook_trust" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "lambda_deployment_hook" {
  count = var.enable_blue_green ? 1 : 0

  name               = "${var.name}-deployment-hook-lambda"
  assume_role_policy = data.aws_iam_policy_document.lambda_deployment_hook_trust.json

  tags = var.tags
}

resource "aws_iam_role_policy_attachment" "lambda_basic_execution" {
  count      = var.enable_blue_green ? 1 : 0
  role       = aws_iam_role.lambda_deployment_hook[0].name
  policy_arn = data.aws_iam_policy.lambda_basic_execution[0].arn
}

data "aws_iam_policy_document" "lambda_ssm" {
  count = var.enable_blue_green ? 1 : 0

  statement {
    sid       = "ReadWriteDeployApprovalParameter"
    effect    = "Allow"
    actions   = ["ssm:GetParameter", "ssm:PutParameter"]
    resources = [aws_ssm_parameter.deploy_approval[0].arn]
  }
}

resource "aws_iam_role_policy" "lambda_ssm" {
  count = var.enable_blue_green ? 1 : 0

  name   = "ssm-deploy-approval"
  role   = aws_iam_role.lambda_deployment_hook[0].id
  policy = data.aws_iam_policy_document.lambda_ssm[0].json
}

resource "aws_lambda_function" "deployment_hook" {
  count = var.enable_blue_green ? 1 : 0

  function_name = "${var.name}-deployment-hook"
  role          = aws_iam_role.lambda_deployment_hook[0].arn
  handler       = "deployment_hook.handler"
  runtime       = "nodejs22.x"
  timeout       = 30

  filename         = data.archive_file.deployment_hook[0].output_path
  source_code_hash = data.archive_file.deployment_hook[0].output_base64sha256

  environment {
    variables = {
      APPROVAL_PARAMETER_NAME = aws_ssm_parameter.deploy_approval[0].name
    }
  }

  tags = var.tags
}

# =============================================================================
# Blue/Green: ECS lifecycle hook IAM role (ECS が Lambda を呼ぶため)
# =============================================================================

data "aws_iam_policy_document" "ecs_lifecycle_hook_trust" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["ecs.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "ecs_lifecycle_hook" {
  count = var.enable_blue_green ? 1 : 0

  name               = "${var.name}-lifecycle-hook"
  assume_role_policy = data.aws_iam_policy_document.ecs_lifecycle_hook_trust.json

  tags = var.tags
}

data "aws_iam_policy_document" "ecs_invoke_lambda" {
  count = var.enable_blue_green ? 1 : 0

  statement {
    sid       = "InvokeDeploymentHookLambda"
    effect    = "Allow"
    actions   = ["lambda:InvokeFunction"]
    resources = [aws_lambda_function.deployment_hook[0].arn]
  }
}

resource "aws_iam_role_policy" "ecs_invoke_lambda" {
  count = var.enable_blue_green ? 1 : 0

  name   = "invoke-deployment-hook-lambda"
  role   = aws_iam_role.ecs_lifecycle_hook[0].id
  policy = data.aws_iam_policy_document.ecs_invoke_lambda[0].json
}
