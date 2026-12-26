import type { Job } from '../../../../domain/job';

/** 画像解析のジョブの処理の入力。 */
export class ItemAnalysisRunDto {
  constructor(readonly job: Job) {}
}
