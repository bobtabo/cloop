/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserSettingVo } from '../../domain/user/valueobject/user-setting-vo';
import { toSnakeCase } from '../../support/mappers/case';

/**
 * 利用設定の API の応答の Response クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SettingResponse {
  /**
   * 利用設定の応答を作ります。
   *
   * @param vo - 値オブジェクト
   * @returns 利用設定の応答の本文
   */
  static detail(vo: UserSettingVo) {
    return toSnakeCase(vo);
  }
}
