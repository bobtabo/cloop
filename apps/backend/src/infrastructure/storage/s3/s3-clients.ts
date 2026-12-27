/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { S3Client } from '@aws-sdk/client-s3';

import type { Config } from '../../config';
import { awsClientOptions } from '../../config/aws-client-options';

/**
 * S3 のクライアントを作ります。
 *
 * s3Public は、クライアント（ブラウザ・スマホ）に渡す署名付き URL を作るためのものです。
 * ローカルの Lambda はコンテナの中から LocalStack に接続するため、ホストから見た URL（AWS_PUBLIC_ENDPOINT_URL）で署名します。
 *
 * @param config - AWS の設定
 * @returns サーバー用と、署名付き URL 用の S3 のクライアント
 */
export function createS3Clients(config: Config['aws']) {
  return {
    s3: new S3Client(awsClientOptions(config, config.endpointUrl)),
    s3Public: new S3Client(awsClientOptions(config, config.publicEndpointUrl ?? config.endpointUrl)),
  };
}
