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

variable "secret_settings" {
  description = "認証・商品検索の設定（認可サーバーのクライアント・ソーシャルログインのプロバイダー・楽天市場・Yahoo!ショッピング。環境変数の名前 → 値。apps/backend/.env から渡す）"
  type        = map(string)
  default     = {}
  sensitive   = true
}

variable "gemini_api_key" {
  description = "Gemini API のキー（apps/backend/.env の GEMINI_API_KEY。空ならワーカーは画像解析の偽物を使う）"
  type        = string
  default     = ""
  sensitive   = true
}

variable "gemini_model" {
  description = "Gemini API のモデル名（apps/backend/.env の GEMINI_MODEL）"
  type        = string
  default     = ""
}

variable "gemini_timeout_ms" {
  description = "Gemini API の 1 回の呼び出しのタイムアウト（ミリ秒。空なら既定の値）"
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

variable "worker_timeout_seconds" {
  description = "ワーカーの Lambda のタイムアウト（秒）。キューの可視性タイムアウトはこの 6 倍にする"
  type        = number
  default     = 120
}

variable "upload_expiration_days" {
  description = "一時領域（uploads/）の画像を消すまでの日数（登録の操作にかかる時間より十分に長くする）"
  type        = number
  default     = 1
}
