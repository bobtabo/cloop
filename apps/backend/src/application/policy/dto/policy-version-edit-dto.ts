/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { PolicyVersionAddDto } from './policy-version-add-dto';

/**
 * 利用規約・プライバシーポリシーの下書きの更新の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PolicyVersionEditDto extends PolicyVersionAddDto {
  /** 版の番号。 */
  number = 0;
  /** 読んだときの楽観排他ロックのバージョン。 */
  version = 0;
}
