# LocalStack 向けの Terraform 定義（ローカル開発環境）
# API Gateway（REST）→ Lambda（API）、画像用の S3、非同期処理用の SQS（デッドレターキューを含む）を作る。
# 非同期処理の Lambda（SQS のワーカー）は #131 で追加する。

terraform {
  required_version = ">= 1.9"

  required_providers {
    aws = {
      source = "hashicorp/aws"
      # 6.58 以降は REST API の作成後に状態（AVAILABLE）を待つが、LocalStack 4.14 は状態を返さず失敗するため固定する
      version = "~> 6.55.0"
    }
  }
}

provider "aws" {
  region                      = var.aws_region
  access_key                  = "test"
  secret_key                  = "test"
  skip_credentials_validation = true
  skip_metadata_api_check     = true
  skip_requesting_account_id  = true
  s3_use_path_style           = true

  endpoints {
    apigateway = var.localstack_endpoint
    iam        = var.localstack_endpoint
    lambda     = var.localstack_endpoint
    logs       = var.localstack_endpoint
    s3         = var.localstack_endpoint
    sqs        = var.localstack_endpoint
    sts        = var.localstack_endpoint
  }
}

locals {
  name = "cloop"
}
