# REST API。すべてのパスを API の Lambda にプロキシ統合する（#14）。
resource "aws_api_gateway_rest_api" "api" {
  name = "${local.name}-api"

  # LocalStack は作り直すたびに ID が変わるため、ID を固定して API の URL を変わらないようにする
  tags = {
    _custom_id_ = local.name
  }
}

resource "aws_api_gateway_resource" "proxy" {
  rest_api_id = aws_api_gateway_rest_api.api.id
  parent_id   = aws_api_gateway_rest_api.api.root_resource_id
  path_part   = "{proxy+}"
}

resource "aws_api_gateway_method" "proxy" {
  rest_api_id   = aws_api_gateway_rest_api.api.id
  resource_id   = aws_api_gateway_resource.proxy.id
  http_method   = "ANY"
  authorization = "NONE"
}

resource "aws_api_gateway_integration" "proxy" {
  rest_api_id             = aws_api_gateway_rest_api.api.id
  resource_id             = aws_api_gateway_resource.proxy.id
  http_method             = aws_api_gateway_method.proxy.http_method
  integration_http_method = "POST"
  type                    = "AWS_PROXY"
  uri                     = aws_lambda_function.api.invoke_arn
}

resource "aws_api_gateway_deployment" "api" {
  rest_api_id = aws_api_gateway_rest_api.api.id

  triggers = {
    redeployment = sha1(jsonencode({
      resource    = [aws_api_gateway_resource.proxy.id, aws_api_gateway_resource.proxy.path_part]
      method      = [aws_api_gateway_method.proxy.id, aws_api_gateway_method.proxy.http_method, aws_api_gateway_method.proxy.authorization]
      integration = [aws_api_gateway_integration.proxy.id, aws_api_gateway_integration.proxy.integration_http_method, aws_api_gateway_integration.proxy.type, aws_api_gateway_integration.proxy.uri]
    }))
  }

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_api_gateway_stage" "api" {
  rest_api_id   = aws_api_gateway_rest_api.api.id
  deployment_id = aws_api_gateway_deployment.api.id
  stage_name    = var.stage_name
}
