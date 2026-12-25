import { S3Client } from '@aws-sdk/client-s3';
import { SQSClient } from '@aws-sdk/client-sqs';

import type { Config } from '../config';

/**
 * AWS のクライアント（S3・SQS）。ローカルは LocalStack に向ける（AWS_ENDPOINT_URL）。
 * s3Public は、クライアント（ブラウザ・スマホ）に渡す署名付き URL を作るためのもの。
 * ローカルの Lambda はコンテナの中から LocalStack に接続するため、ホストから見た URL（AWS_PUBLIC_ENDPOINT_URL）で署名する。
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
