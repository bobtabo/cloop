/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { PolicyVersionTargetDto } from './policy-version-target-dto';

/**
 * 利用規約・プライバシーポリシーの公開の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PolicyPublicationAddDto extends PolicyVersionTargetDto {
  /** 適用開始日（YYYY-MM-DD、日本時間）。 */
  effectiveOn = '';
  /** 読んだときの楽観排他ロックのバージョン。 */
  version = 0;
}
