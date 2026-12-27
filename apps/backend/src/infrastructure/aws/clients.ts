/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { S3Client } from '@aws-sdk/client-s3';
import { SQSClient } from '@aws-sdk/client-sqs';

import type { Config } from '../config';

/**
 * AWS のクライアント（S3・SQS）を作ります。ローカルは LocalStack に向けます（AWS_ENDPOINT_URL）。
 *
 * s3Public は、クライアント（ブラウザ・スマホ）に渡す署名付き URL を作るためのものです。
 * ローカルの Lambda はコンテナの中から LocalStack に接続するため、ホストから見た URL（AWS_PUBLIC_ENDPOINT_URL）で署名します。
 *
 * @param config - AWS の設定
 * @returns S3・SQS のクライアント
 */
export function createAwsClients(config: Config['aws']) {
  const base = { region: config.region, maxAttempts: 2 };
  const local = (endpoint: string | null) =>
    endpoint ? { endpoint, forcePathStyle: true, credentials: { accessKeyId: 'test', secretAccessKey: 'test' } } : {};
  return {
    s3: new S3Client({ ...base, ...local(config.endpointUrl) }),
    s3Public: new S3Client({ ...base, ...local(config.publicEndpointUrl ?? config.endpointUrl) }),
    sqs: new SQSClient({ ...base, ...local(config.endpointUrl) }),
  };
}

export type AwsClients = ReturnType<typeof createAwsClients>;
