/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { PolicyVersionListDto } from './policy-version-list-dto';

/**
 * 利用規約・プライバシーポリシーの下書きの作成の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PolicyVersionAddDto extends PolicyVersionListDto {
  /** 変更の概要。 */
  summary = '';
  /** 本文（Tiptap の JSON の文書、形は Service で確かめる）。 */
  body: unknown = null;
}
