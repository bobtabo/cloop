/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { WearEvaluationDto } from '../../application/wear-record/dto/wear-evaluation-dto';
import { WearRecordAddDto } from '../../application/wear-record/dto/wear-record-add-dto';
import { WearRecordCalendarDto } from '../../application/wear-record/dto/wear-record-calendar-dto';
import { WearRecordDeleteDto } from '../../application/wear-record/dto/wear-record-delete-dto';
import { WearRecordDetailDto } from '../../application/wear-record/dto/wear-record-detail-dto';
import { WearRecordEvaluationUpdateDto } from '../../application/wear-record/dto/wear-record-evaluation-update-dto';
import { WearRecordInputDto } from '../../application/wear-record/dto/wear-record-input-dto';
import { WearRecordListDto } from '../../application/wear-record/dto/wear-record-list-dto';
import { WearRecordUpdateDto } from '../../application/wear-record/dto/wear-record-update-dto';
import { WearRecordAdd } from '../../application/wear-record/wear-record-add';
import { WearRecordCalendar } from '../../application/wear-record/wear-record-calendar';
import { WearRecordDelete } from '../../application/wear-record/wear-record-delete';
import { WearRecordDetail } from '../../application/wear-record/wear-record-detail';
import { WearRecordEvaluationUpdate } from '../../application/wear-record/wear-record-evaluation-update';
import { WearRecordList } from '../../application/wear-record/wear-record-list';
import { WearRecordService, type WearRecordServiceDeps } from '../../application/wear-record/wear-record-service';
import { WearRecordUpdate } from '../../application/wear-record/wear-record-update';
import { NotFoundError } from '../../errors/not-found-error';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import { assign } from '../../support/mappers/assign';
import type { AppEnv, BodyOf } from '../http/env';
import { requireUserId } from '../middleware/authenticate';
import { WearRecordResponse } from '../response/wear-record-response';

/** 着用履歴の Controller の部品。 */
export type WearRecordControllerDeps = Omit<WearRecordServiceDeps, 'logger'> & { transactions: TransactionRunner };

/**
 * 着用履歴の API の Controller クラスです（入力 → DTO → UseCase → Response。#32）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordController {
  /**
   * コンストラクタです。
   *
   * @param deps - Service の部品・トランザクションの実行
   */
  constructor(private readonly deps: WearRecordControllerDeps) {}

  /**
   * リクエストごとの Service を作ります（ログにリクエストの文脈を付けるため）。
   *
   * @param c - リクエストの文脈
   * @returns 着用履歴の Service
   */
  private service(c: Context<AppEnv>): WearRecordService {
    return new WearRecordService({ ...this.deps, logger: c.get('logger') });
  }

  /**
   * パスの着用履歴 ID を返します。
   *
   * @param c - リクエストの文脈
   * @returns 着用履歴 ID
   */
  private wearRecordId(c: Context<AppEnv>): number {
    return c.get('input').path.id as number;
  }

  /**
   * 着用履歴を登録します（POST /wear-records/store）。
   *
   * @param c - リクエストの文脈
   * @returns 登録した着用履歴
   */
  async add(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'createWearRecord'>;
    const dto = assign(new WearRecordAddDto(), {
      userId: requireUserId(c),
      input: assign(new WearRecordInputDto(), body),
      itemIds: body.item_ids,
      evaluation: assign(new WearEvaluationDto(), body),
    });
    const vo = await new WearRecordAdd(this.service(c), this.deps.transactions).execute(dto);
    return c.json(WearRecordResponse.detail(vo));
  }

  /**
   * 着用履歴を一覧・検索します（GET /wear-records）。
   *
   * @param c - リクエストの文脈
   * @returns 一覧の 1 ページ
   */
  async list(c: Context<AppEnv>) {
    const dto = assign(new WearRecordListDto(), { ...c.get('input').query, userId: requireUserId(c) });
    return c.json(WearRecordResponse.list(await new WearRecordList(this.service(c)).execute(dto)));
  }

  /**
   * 月の着用履歴を日ごとに返します（GET /wear-records/calendar）。
   *
   * @param c - リクエストの文脈
   * @returns カレンダー
   */
  async calendar(c: Context<AppEnv>) {
    const dto = assign(new WearRecordCalendarDto(), { ...c.get('input').query, userId: requireUserId(c) });
    return c.json(WearRecordResponse.calendar(await new WearRecordCalendar(this.service(c)).execute(dto)));
  }

  /**
   * 着用履歴の詳細を返します（GET /wear-records/{id}）。
   *
   * @param c - リクエストの文脈
   * @returns 着用履歴
   */
  async detail(c: Context<AppEnv>) {
    const dto = assign(new WearRecordDetailDto(), { userId: requireUserId(c), wearRecordId: this.wearRecordId(c) });
    return c.json(WearRecordResponse.detail(await new WearRecordDetail(this.service(c)).execute(dto)));
  }

  /**
   * 着用情報を訂正します（PUT /wear-records/{id}/update）。
   *
   * @param c - リクエストの文脈
   * @returns 成功の応答
   */
  async update(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'updateWearRecord'>;
    const dto = assign(new WearRecordUpdateDto(), {
      userId: requireUserId(c),
      wearRecordId: this.wearRecordId(c),
      input: assign(new WearRecordInputDto(), body),
      itemIds: body.item_ids,
      version: body.version,
    });
    await new WearRecordUpdate(this.service(c), this.deps.transactions).execute(dto);
    return c.json({ message: 'SUCCESS' });
  }

  /**
   * 着用時の評価を登録・編集します（PUT /wear-records/{id}/evaluation/update）。
   *
   * @param c - リクエストの文脈
   * @returns 成功の応答
   */
  async updateEvaluation(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'updateWearRecordEvaluation'>;
    const dto = assign(new WearRecordEvaluationUpdateDto(), {
      userId: requireUserId(c),
      wearRecordId: this.wearRecordId(c),
      evaluation: assign(new WearEvaluationDto(), body),
      version: body.version,
    });
    await new WearRecordEvaluationUpdate(this.service(c)).execute(dto);
    return c.json({ message: 'SUCCESS' });
  }

  /**
   * 着用履歴を物理削除します（DELETE /wear-records/{id}/delete）。
   *
   * @param c - リクエストの文脈
   * @returns 成功の応答
   */
  async delete(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'deleteWearRecord'>;
    const dto = assign(new WearRecordDeleteDto(), {
      userId: requireUserId(c),
      wearRecordId: this.wearRecordId(c),
      version: body.version,
    });
    await new WearRecordDelete(this.service(c)).execute(dto);
    return c.json({ message: 'SUCCESS' });
  }

  /**
   * 冪等キーで再送されたときの応答を、いまの着用履歴で作り直します（署名付き URL の期限が切れないように）。
   *
   * 着用履歴がもう無いときは、最初の応答をそのまま返します。
   *
   * @param body - 最初の応答
   * @param c - リクエストの文脈
   * @returns 再送の応答
   */
  async replayAdd(body: unknown, c: Context<AppEnv>) {
    const id = (body as { id?: unknown }).id;
    if (typeof id !== 'number') return body;
    const dto = assign(new WearRecordDetailDto(), { userId: requireUserId(c), wearRecordId: id });
    try {
      return WearRecordResponse.detail(await new WearRecordDetail(this.service(c)).execute(dto));
    } catch (error) {
      if (error instanceof NotFoundError) return body;
      throw error;
    }
  }
}
