import type { JobFailureCode, JobStatus, JobType } from '..';
import type { ItemAnalysisResult } from '../../item-analysis';

/** 画像解析の結果に、表示用の署名付き URL を足したもの。 */
export type ItemAnalysisResultDetail = {
  detectedItems: (ItemAnalysisResult['detectedItems'][number] & { imageUrls: string[] })[];
};

/** ジョブの状態・結果（GET /jobs/{job_id}）。 */
export class JobDetailVo {
  readonly jobId: string;
  readonly type: JobType;
  readonly status: JobStatus;
  /** 完了したときだけの結果（画像解析は ItemAnalysisResultDetail）。完了していなければ undefined。 */
  readonly result: unknown;
  /** 失敗したときだけの理由。失敗していなければ undefined。 */
  readonly failure: JobFailureCode | null | undefined;

  constructor(fields: {
    jobId: string;
    type: JobType;
    status: JobStatus;
    result: unknown;
    failure: JobFailureCode | null | undefined;
  }) {
    this.jobId = fields.jobId;
    this.type = fields.type;
    this.status = fields.status;
    this.result = fields.result;
    this.failure = fields.failure;
  }
}
