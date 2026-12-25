variable "aws_region" {
  description = "AWS リージョン"
  type        = string
  default     = "ap-northeast-1"
}

variable "localstack_endpoint" {
  description = "ホストから見た LocalStack のエンドポイント"
  type        = string
  default     = "http://localhost:4567"
}

variable "stage_name" {
  description = "API Gateway のステージ名"
  type        = string
  default     = "local"
}

variable "lambda_dist_dir" {
  description = "Lambda のビルド結果（index.mjs）があるディレクトリの絶対パス。ホットリロードでこのディレクトリをそのまま読み込む"
  type        = string
}

variable "db_name" {
  description = "MySQL のデータベース名"
  type        = string
  default     = "cloop"
}

variable "db_user" {
  description = "MySQL のユーザー名"
  type        = string
  default     = "cloop"
}

variable "db_password" {
  description = "MySQL のパスワード"
  type        = string
  sensitive   = true
}

variable "auth_server_url" {
  description = "Lambda のコンテナから見た認可サーバーの URL（未設定なら空）"
  type        = string
  default     = ""
}

variable "web_origins" {
  description = "CORS で受け付ける Web アプリのオリジン（カンマ区切り）"
  type        = string
  default     = "http://localhost:3000"
}

variable "sqs_max_receive_count" {
  description = "デッドレターキューに移すまでの受信回数"
  type        = number
  default     = 3
}
