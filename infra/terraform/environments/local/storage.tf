# 画像を置く非公開のバケット（#24）。一時領域のライフサイクル・CORS は #131 で扱う。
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
