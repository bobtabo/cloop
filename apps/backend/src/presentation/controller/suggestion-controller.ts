/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { JobService, type JobServiceDeps } from '../../application/job/job-service';
import { SuggestionAddDto } from '../../application/suggestion/dto/suggestion-add-dto';
import { SuggestionRegenerationAddDto } from '../../application/suggestion/dto/suggestion-regeneration-add-dto';
import { SuggestionUserDto } from '../../application/suggestion/dto/suggestion-user-dto';
import { SuggestionAdd } from '../../application/suggestion/suggestion-add';
import { SuggestionCurrentDetail } from '../../application/suggestion/suggestion-current-detail';
import { SuggestionRegenerationAdd } from '../../application/suggestion/suggestion-regeneration-add';
import { SuggestionRevert } from '../../application/suggestion/suggestion-revert';
import { SuggestionService, type SuggestionServiceDeps } from '../../application/suggestion/suggestion-service';
import { assign } from '../../support/mappers/assign';
import type { AppEnv, BodyOf } from '../http/env';
import { requireUserId } from '../middleware/authenticate';
import { JobResponse } from '../response/job-response';
import { SuggestionResponse } from '../response/suggestion-response';

export type SuggestionControllerDeps = Omit<SuggestionServiceDeps, 'logger'> & {
  jobs: Omit<JobServiceDeps, 'logger' | 'imageUrlSigner' | 'now'>;
};

/**
 * コーディネート提案の API の Controller クラスです（#2・#35）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SuggestionController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存する部品
   */
  constructor(private readonly deps: SuggestionControllerDeps) {}

  /**
   * 提案の Service を作ります（リクエストのロガーを使います）。
   *
   * @param c - リクエストのコンテキスト
   * @returns 提案の Service
   */
  private service(c: Context<AppEnv>): SuggestionService {
    const { jobs: _jobs, ...deps } = this.deps;
    return new SuggestionService({ ...deps, logger: c.get('logger') });
  }

  /**
   * ジョブの Service を作ります（リクエストのロガーを使います）。
   *
   * @param c - リクエストのコンテキスト
   * @returns ジョブの Service
   */
  private jobs(c: Context<AppEnv>): JobService {
    const { jobs, imageUrlSigner, now } = this.deps;
    return new JobService({ ...jobs, imageUrlSigner, now, logger: c.get('logger') });
  }

  /**
   * 提案のジョブを登録します。
   *
   * @param c - リクエストのコンテキスト
   * @returns 受け付けたジョブの応答（202）
   */
  async add(c: Context<AppEnv>) {
    const dto = assign(new SuggestionAddDto(), {
      ...(c.get('input').body as BodyOf<'createSuggestion'>),
      userId: requireUserId(c),
      requestId: c.get('requestId'),
    });
    const job = await new SuggestionAdd(this.jobs(c), this.service(c)).execute(dto);
    return c.json(JobResponse.accepted(job), 202);
  }

  /**
   * 再提案のジョブを登録します。
   *
   * @param c - リクエストのコンテキスト
   * @returns 受け付けたジョブの応答（202）
   */
  async addRegeneration(c: Context<AppEnv>) {
    const dto = assign(new SuggestionRegenerationAddDto(), {
      ...(c.get('input').body as BodyOf<'createSuggestionRegeneration'>),
      userId: requireUserId(c),
      requestId: c.get('requestId'),
    });
    const job = await new SuggestionRegenerationAdd(this.jobs(c), this.service(c)).execute(dto);
    return c.json(JobResponse.accepted(job), 202);
  }

  /**
   * 直前の提案結果を、初回の提案結果に戻します。
   *
   * @param c - リクエストのコンテキスト
   * @returns 成功の応答
   */
  async revert(c: Context<AppEnv>) {
    const dto = assign(new SuggestionUserDto(), { userId: requireUserId(c) });
    await new SuggestionRevert(this.service(c)).execute(dto);
    return c.json({ message: 'SUCCESS' });
  }

  /**
   * 本人の提案結果を返します。
   *
   * @param c - リクエストのコンテキスト
   * @returns 提案結果の応答
   */
  async current(c: Context<AppEnv>) {
    const dto = assign(new SuggestionUserDto(), { userId: requireUserId(c) });
    return c.json(SuggestionResponse.set(await new SuggestionCurrentDetail(this.service(c)).execute(dto)));
  }
}
