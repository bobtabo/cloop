/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AnnouncementAddDto } from './announcement-add-dto';

/**
 * お知らせの更新の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AnnouncementEditDto extends AnnouncementAddDto {
  /** お知らせの ID。 */
  id = 0;
  /** 読んだときの楽観排他ロックのバージョン。 */
  version = 0;
}
