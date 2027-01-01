/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { MaintenanceNoticeVo } from '../../domain/maintenance/valueobject/maintenance-notice-vo';
import type { MaintenanceService } from './maintenance-service';

/**
 * いまメンテナンス中かを確かめる UseCase クラスです（利用者の API の前に使う）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MaintenanceCurrentDetail {
  /**
   * コンストラクタです。
   *
   * @param service - メンテナンスの Service
   */
  constructor(private readonly service: MaintenanceService) {}

  /**
   * いまメンテナンス中なら、スマホアプリに出す知らせを返します。
   * 開始・解除をすぐに反映するため、リクエストごとに DB から読みます。
   *
   * @returns メンテナンス中の知らせ（メンテナンス中でなければ null）
   */
  async execute(): Promise<MaintenanceNoticeVo | null> {
    const running = await this.service.findRunning(this.service.now());
    return running === null ? null : new MaintenanceNoticeVo(running);
  }
}
