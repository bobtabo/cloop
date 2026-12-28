/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { WearRecordInputDto } from './wear-record-input-dto';

/**
 * 着用履歴の編集の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordUpdateDto {
  userId = 0;
  wearRecordId = 0;
  /** 着用情報。 */
  input = new WearRecordInputDto();
  /** 着用したアイテム。 */
  itemIds: number[] = [];
  /** 更新前のバージョン（楽観排他ロック）。 */
  version = 0;
}
