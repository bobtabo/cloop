/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { toJstDateTime } from '@cloop/shared';

import type { ProviderLinkVo } from '../../domain/user/valueobject/provider-link-vo';
import { toSnakeCase } from '../../support/mappers/case';

/**
 * 認証プロバイダーの API の応答の Response クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ProviderResponse {
  /**
   * プロバイダーの連携の状態の応答を作ります。
   *
   * @param vo - 値オブジェクト
   * @returns 連携の状態の応答の本文
   */
  static link(vo: ProviderLinkVo) {
    return toSnakeCase(vo, { formatDate: toJstDateTime });
  }

  /**
   * すべてのプロバイダーの連携の状態の応答を作ります。
   *
   * @param vos - 連携の状態の一覧
   * @returns 連携の状態の一覧の応答の本文
   */
  static list(vos: ProviderLinkVo[]) {
    return { data: vos.map((vo) => ProviderResponse.link(vo)) };
  }
}
