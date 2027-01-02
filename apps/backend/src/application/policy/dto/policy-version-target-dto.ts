/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { PolicyVersionListDto } from './policy-version-list-dto';

/**
 * 1 つの版を扱う（詳細）入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PolicyVersionTargetDto extends PolicyVersionListDto {
  /** 版の番号。 */
  number = 0;
}
