/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { UserSettingDetailDto } from '../../application/user/dto/user-setting-detail-dto';
import { UserSettingUpdateDto } from '../../application/user/dto/user-setting-update-dto';
import { UserService, type UserServiceDeps } from '../../application/user/user-service';
import { UserSettingDetail } from '../../application/user/user-setting-detail';
import { UserSettingUpdate } from '../../application/user/user-setting-update';
import type { AppEnv, BodyOf } from '../http/env';
import { requireUserId } from '../middleware/authenticate';
import { SettingResponse } from '../response/setting-response';

export type SettingControllerDeps = Omit<UserServiceDeps, 'logger'>;

/**
 * 利用設定の API の Controller クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SettingController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存する部品
   */
  constructor(private readonly deps: SettingControllerDeps) {}

  /**
   * リクエストのロガーを使う Service を作ります。
   *
   * @param c - リクエストのコンテキスト
   * @returns ユーザーの Service
   */
  private service(c: Context<AppEnv>): UserService {
    return new UserService({ ...this.deps, logger: c.get('logger') });
  }

  /**
   * 利用設定を返します。
   *
   * @param c - リクエストのコンテキスト
   * @returns 利用設定の応答
   */
  async detail(c: Context<AppEnv>) {
    const vo = await new UserSettingDetail(this.service(c)).execute(new UserSettingDetailDto(requireUserId(c)));
    return c.json(SettingResponse.detail(vo));
  }

  /**
   * 利用設定を保存します。
   *
   * @param c - リクエストのコンテキスト
   * @returns 成功の応答
   */
  async update(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'updateSettings'>;
    const change = {
      region: body.region,
      temperatureTendency: body.temperature_tendency,
      lifestyle: body.lifestyle ?? null,
    };
    await new UserSettingUpdate(this.service(c)).execute(
      new UserSettingUpdateDto(requireUserId(c), change, body.version),
    );
    return c.json({ message: 'SUCCESS' });
  }
}
