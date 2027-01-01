/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserOperationType } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';

/**
 * 利用者への操作の記録（操作した人の名前つき）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserOperationVo {
  readonly id!: number;
  readonly operation!: UserOperationType;
  /** 利用停止の理由（利用停止のときだけ）。 */
  readonly reason!: string | null;
  /** 操作した管理サイトのアカウントの名前。 */
  readonly staffName!: string;
  readonly operatedAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<UserOperationVo, never>) {
    assign(this, fields);
  }
}
