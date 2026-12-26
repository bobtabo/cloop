import { Hono } from 'hono';

import type { ImageUrlSigner } from '../../domain/image/gateway/image-url-signer';
import type { JobStore } from '../../domain/job/gateway/job-store';
import { getJob } from '../../application/usecase/job/jobs';
import type { ItemAnalysisResult } from '../../domain/item-analysis';
import type { Job } from '../../domain/job';
import type { AppEnv } from '../http/env';
import { type Authenticator, requireUserId } from '../middleware/authenticate';

/** 確認画面で表示する画像の署名付き URL の有効期限（秒）。結果を受け取ってすぐに表示する前提で短くする（#24）。 */
export const ANALYSIS_IMAGE_URL_EXPIRES_SECONDS = 60 * 60;

/**
 * 画像解析の結果（OpenAPI の ItemAnalysisResult）。
 * 表示用の URL は有効期限があるため、結果には保持せず、問い合わせのたびに署名する。
 */
async function toItemAnalysisResponse(result: ItemAnalysisResult, signer: ImageUrlSigner) {
  return {
    detected_items: await Promise.all(
      result.detectedItems.map(async (item) => ({
        name: item.name,
        category: item.category,
        color: item.color,
        pattern: item.pattern,
        material: item.material,
        thickness: item.thickness,
        size: item.size,
        brand: item.brand,
        image_keys: item.imageKeys,
        image_urls: await Promise.all(
          item.imageKeys.map((key) => signer.sign(key, ANALYSIS_IMAGE_URL_EXPIRES_SECONDS)),
        ),
      })),
    ),
  };
}

const isItemAnalysisResult = (value: unknown): value is ItemAnalysisResult =>
  typeof value === 'object' && value !== null && Array.isArray((value as ItemAnalysisResult).detectedItems);

/** ジョブの応答（OpenAPI の Job）。結果は完了したときだけ、理由は失敗したときだけ含める。 */
export async function toJobResponse(job: Job, signer: ImageUrlSigner) {
  const result =
    job.status === 'completed' && job.type === 'item_analysis' && isItemAnalysisResult(job.result)
      ? await toItemAnalysisResponse(job.result, signer)
      : job.result;
  return {
    job_id: job.jobId,
    type: job.type,
    status: job.status,
    ...(job.status === 'completed' ? { result } : {}),
    ...(job.status === 'failed' ? { message: job.failure ?? null } : {}),
  };
}

/** 非同期ジョブの状態の問い合わせ（#13）。 */
export function jobsRoute(deps: { authenticate: Authenticator; store: JobStore; imageUrlSigner: ImageUrlSigner }) {
  return new Hono<AppEnv>().get('/jobs/:job_id', deps.authenticate, async (c) => {
    const job = await getJob(deps, { userId: requireUserId(c), jobId: c.req.param('job_id') });
    return c.json(await toJobResponse(job, deps.imageUrlSigner));
  });
}
