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

  # Lambda のコンテナは Docker ネットワーク cloop の中で動くため、サービス名で接続する
  environment {
    variables = {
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
      S3_IMAGES_BUCKET = aws_s3_bucket.images.bucket
      SQS_JOBS_URL     = "http://localstack:4566/000000000000/${aws_sqs_queue.jobs.name}"
      AUTH_SERVER_URL  = var.auth_server_url
    }
  }
}

resource "aws_lambda_permission" "apigateway" {
  statement_id  = "AllowAPIGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.api.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_api_gateway_rest_api.api.execution_arn}/*/*"
}
