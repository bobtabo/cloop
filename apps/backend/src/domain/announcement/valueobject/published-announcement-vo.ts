/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';

import { assign } from '../../../support/mappers/assign';

/**
 * 公開中のお知らせ（スマホアプリの利用者向け）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PublishedAnnouncementVo {
  readonly id!: number;
  readonly title!: string;
  readonly body!: components['schemas']['RichText'];
  readonly publishStartAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<PublishedAnnouncementVo, never>) {
    assign(this, fields);
  }
}
