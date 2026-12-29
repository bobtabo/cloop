/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { assign } from '../../../support/mappers/assign';

/**
 * 管理サイトの利用申請の通知の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ApprovalRequestVo {
  /** 申請したアカウントの ID。 */
  readonly accountId!: number;
  /** 申請したアカウントの名前（無ければ null）。 */
  readonly name!: string | null;
  readonly email!: string;
  /** 申請の日時（初回ログインの日時）。 */
  readonly requestedAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<ApprovalRequestVo, never>) {
    assign(this, fields);
  }
}
