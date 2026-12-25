output "api_gateway_id" {
  description = "API Gateway の ID"
  value       = aws_api_gateway_rest_api.api.id
}

output "api_url" {
  description = "ホストから見た API の URL"
  value       = "${var.localstack_endpoint}/restapis/${aws_api_gateway_rest_api.api.id}/${var.stage_name}/_user_request_/api"
}

output "s3_images_bucket" {
  description = "画像のバケット名"
  value       = aws_s3_bucket.images.bucket
}

output "sqs_jobs_url" {
  description = "ジョブのキューの URL（ホストから見た値）"
  value       = aws_sqs_queue.jobs.url
}

output "sqs_jobs_dlq_url" {
  description = "デッドレターキューの URL（ホストから見た値）"
  value       = aws_sqs_queue.jobs_dlq.url
}
