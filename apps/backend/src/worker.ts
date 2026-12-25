import { bootstrapInfrastructure } from './bootstrap';
import { createJobWorker, type JobHandlers } from './application/job/worker';
import { createSqsHandler } from './presentation/worker/sqs-handler';

/** ジョブの種類ごとの処理。画像解析は #133、提案・再提案は #137 で足す。 */
const handlers: JobHandlers = {};

const infra = await bootstrapInfrastructure();

/** SQS → ワーカーの Lambda の入口（LocalStack・AWS）。 */
export const handler = createSqsHandler({
  processJob: createJobWorker(
    { store: infra.jobStore, handlers, logger: infra.logger },
    { maxReceiveCount: infra.config.jobs.maxReceiveCount, leaseSeconds: infra.config.jobs.leaseSeconds },
  ),
  queue: infra.jobQueue,
  logger: infra.logger,
});
