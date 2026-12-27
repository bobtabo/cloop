/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Job } from '../../domain/job';
import type { ItemAnalysisResultDetail, JobDetailVo } from '../../domain/job/valueobject/job-detail-vo';
import { toSnakeCase } from '../../support/mappers/case';

/**
 * 画像解析の結果（署名付き URL を付けたもの）の形かを判定します。
 *
 * @param value - 値
 * @returns 画像解析の結果なら true
 */
const isItemAnalysisDetail = (value: unknown): value is ItemAnalysisResultDetail =>
  typeof value === 'object' && value !== null && Array.isArray((value as ItemAnalysisResultDetail).detectedItems);

/** 非同期ジョブの応答（値オブジェクト → API の形）。 */
export const JobResponse = {
  /** 登録を受け付けた（202）。 */
  accepted(job: Job) {
    return { job_id: job.jobId, status: job.status };
  },

  /** ジョブの状態（OpenAPI の Job）。結果は完了したときだけ、理由は失敗したときだけ含める。 */
  detail(vo: JobDetailVo) {
    const result = vo.type === 'item_analysis' && isItemAnalysisDetail(vo.result) ? toSnakeCase(vo.result) : vo.result;
    return {
      job_id: vo.jobId,
      type: vo.type,
      status: vo.status,
      ...(vo.status === 'completed' ? { result } : {}),
      ...(vo.status === 'failed' ? { message: vo.failure ?? null } : {}),
    };
  },
};
