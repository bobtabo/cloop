resource "aws_iam_role" "lambda" {
  name = "${local.name}-lambda"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action    = "sts:AssumeRole"
      Effect    = "Allow"
      Principal = { Service = "lambda.amazonaws.com" }
    }]
  })
}

locals {
  # Lambda のコンテナは Docker ネットワーク cloop の中で動くため、サービス名で接続する
  lambda_environment = {
    APP_ENV          = "local"
    LOG_LEVEL        = "debug"
    WEB_ORIGINS      = var.web_origins
    DB_HOST          = "mysql"
    DB_PORT          = "3306"
    DB_NAME          = var.db_name
    DB_USER          = var.db_user
    DB_PASSWORD      = var.db_password
    VALKEY_HOST      = "valkey"
    VALKEY_PORT      = "6379"
    AWS_ENDPOINT_URL = "http://localstack:4566"
    # クライアント（ブラウザ・スマホ）に渡す署名付き URL は、ホストから見た LocalStack に向ける
    AWS_PUBLIC_ENDPOINT_URL = var.localstack_endpoint
    S3_IMAGES_BUCKET        = aws_s3_bucket.images.bucket
    SQS_JOBS_URL            = "http://localstack:4566/000000000000/${aws_sqs_queue.jobs.name}"
    SQS_MAX_RECEIVE_COUNT   = tostring(var.sqs_max_receive_count)
    # ジョブの実行する権利の期限。ワーカーのタイムアウトより長く、可視性タイムアウト（タイムアウトの 6 倍）より短くする
    JOB_LEASE_SECONDS = tostring(var.worker_timeout_seconds * 2)
    AUTH_SERVER_URL   = var.auth_server_url
    # 空ならワーカーは画像解析の偽物（スタブ）を使う
    GEMINI_API_KEY    = var.gemini_api_key
    GEMINI_MODEL      = var.gemini_model
    GEMINI_TIMEOUT_MS = var.gemini_timeout_ms
  }
  # ワーカーのビルド結果（API と同じ親のディレクトリの worker）
  worker_dist_dir = "${dirname(var.lambda_dist_dir)}/worker"
}

# API の Lambda。
# s3_bucket に "hot-reload" を指定すると、LocalStack は s3_key のディレクトリをそのまま読み込み、
# ファイルの変更を自動で反映する（ホットリロード）。ビルドの監視は pnpm --filter @cloop/backend dev:lambda。
resource "aws_lambda_function" "api" {
  function_name = "${local.name}-api"
  role          = aws_iam_role.lambda.arn
  runtime       = "nodejs24.x"
  handler       = "index.handler"
  timeout       = 30
  memory_size   = 512

  s3_bucket = "hot-reload"
  s3_key    = var.lambda_dist_dir

  environment {
    variables = merge(local.lambda_environment, var.secret_settings)
  }
}

resource "aws_lambda_permission" "apigateway" {
  statement_id  = "AllowAPIGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.api.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_api_gateway_rest_api.api.execution_arn}/*/*"
}

# 非同期処理（ジョブ）のワーカーの Lambda（#13）。API と同じくホットリロードで読み込む。
# タイムアウトは、キューの可視性タイムアウト（queue.tf）より短くする（処理中に同じメッセージが再配信されないように）。
resource "aws_lambda_function" "worker" {
  function_name = "${local.name}-worker"
  role          = aws_iam_role.lambda.arn
  runtime       = "nodejs24.x"
  handler       = "index.handler"
  timeout       = var.worker_timeout_seconds
  memory_size   = 1024

  s3_bucket = "hot-reload"
  s3_key    = local.worker_dist_dir

  environment {
    variables = merge(local.lambda_environment, var.secret_settings)
  }
}

# キューからワーカーにメッセージを渡す。失敗したメッセージだけを返し（ReportBatchItemFailures）、再配信させる
resource "aws_lambda_event_source_mapping" "worker_jobs" {
  event_source_arn        = aws_sqs_queue.jobs.arn
  function_name           = aws_lambda_function.worker.arn
  batch_size              = 1
  function_response_types = ["ReportBatchItemFailures"]
}
