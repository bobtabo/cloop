/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * お知らせの登録の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AnnouncementAddDto {
  /** ログイン状態の管理サイトのアカウントの ID。 */
  accountId = 0;
  title = '';
  /** 本文（Tiptap の JSON の文書、形は UseCase で確かめる）。 */
  body: unknown = null;
  /** 公開するか（false は下書き）。 */
  publish = false;
  /** 公開開始日時（ISO 8601、省略するとすぐに公開）。 */
  publishStartAt: string | null = null;
  /** 公開終了日時（ISO 8601、省略すると無期限）。 */
  publishEndAt: string | null = null;
}
