# 非同期処理のジョブのキュー（#13）。決めた回数を超えて失敗したメッセージはデッドレターキューへ移す。
resource "aws_sqs_queue" "jobs_dlq" {
  name = "${local.name}-jobs-dlq"
}

resource "aws_sqs_queue" "jobs" {
  name = "${local.name}-jobs"

  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.jobs_dlq.arn
    maxReceiveCount     = var.sqs_max_receive_count
  })
}
