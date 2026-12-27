# 画像を置く非公開のバケット（#24）。
resource "aws_s3_bucket" "images" {
  bucket        = "${local.name}-images"
  force_destroy = true
}

resource "aws_s3_bucket_public_access_block" "images" {
  bucket                  = aws_s3_bucket.images.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# 一時領域（uploads/）の画像は、一定期間後に自動で消す（#24。解析だけして登録しなかった画像も消える）
resource "aws_s3_bucket_lifecycle_configuration" "images" {
  bucket = aws_s3_bucket.images.id

  rule {
    id     = "expire-uploads"
    status = "Enabled"

    filter {
      prefix = "uploads/"
    }

    expiration {
      days = var.upload_expiration_days
    }
  }
}

# Web アプリ（ブラウザ）から署名付き URL（POST）で直接アップロードし、署名付き URL（GET）で表示する
resource "aws_s3_bucket_cors_configuration" "images" {
  bucket = aws_s3_bucket.images.id

  cors_rule {
    allowed_methods = ["POST", "GET"]
    allowed_origins = [for origin in split(",", var.web_origins) : trimspace(origin) if trimspace(origin) != ""]
    allowed_headers = ["*"]
    max_age_seconds = 600
  }
}
