/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { JobFailureCode, JobStatus, JobType } from '../job';
import type { ItemAnalysisResult } from '../../item-analysis';
import { assign } from '../../../support/mappers/assign';

/** 画像解析の結果に、表示用の署名付き URL を足したもの。 */
export type ItemAnalysisResultDetail = {
  detectedItems: (ItemAnalysisResult['detectedItems'][number] & { imageUrls: string[] })[];
};

/**
 * ジョブの状態・結果（GET /jobs/{job_id}）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class JobDetailVo {
  readonly jobId!: string;
  readonly type!: JobType;
  readonly status!: JobStatus;
  /**
   * 完了したときだけの結果（画像解析は ItemAnalysisResultDetail）。
   * 完了していなければ undefined。
   */
  readonly result!: unknown;
  /**
   * 失敗したときだけの理由。
   * 失敗していなければ undefined。
   */
  readonly failure!: JobFailureCode | null | undefined;

  /**
   * コンストラクタです。
   *
   * @param fields - ジョブ ID・種類・状態・結果・失敗の理由
   */
  constructor(fields: {
    jobId: string;
    type: JobType;
    status: JobStatus;
    result: unknown;
    failure: JobFailureCode | null | undefined;
  }) {
    assign(this, fields);
  }
}
