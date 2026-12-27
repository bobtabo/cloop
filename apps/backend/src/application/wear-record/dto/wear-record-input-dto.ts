/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { DateString, Region, Scene } from '@cloop/shared';

import type { WearRecordInput } from '../../../domain/wear-record/entity/wear-record';

/**
 * 着用情報（登録・編集で受け取る着用日・活動地域・着用シーン）の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordInputDto implements WearRecordInput {
  /** 着用日（今日以前）。 */
  wornOn: DateString = '';
  /** 活動地域。 */
  region: Region = 'tokyo';
  /** 着用シーン。 */
  scene: Scene | null = null;
}
