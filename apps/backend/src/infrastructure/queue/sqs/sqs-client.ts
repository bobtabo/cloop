/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { SQSClient } from '@aws-sdk/client-sqs';

import type { Config } from '../../config';
import { awsClientOptions } from '../../config/aws-client-options';

/**
 * SQS のクライアントを作ります。
 *
 * @param config - AWS の設定
 * @returns SQS のクライアント
 */
export function createSqsClient(config: Config['aws']): SQSClient {
  return new SQSClient(awsClientOptions(config, config.endpointUrl));
}
