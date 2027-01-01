/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// API ができるまでの、モックの画面で使う型

/** お知らせの公開の状態。 */
export type AnnouncementStatus = 'draft' | 'scheduled' | 'published' | 'ended';

/** お知らせの一覧の絞り込み。 */
export type AnnouncementFilter = 'all' | AnnouncementStatus;

/** 一覧の 1 行のお知らせ。 */
export type AnnouncementRow = {
  /** お知らせ ID */
  id: number;
  /** タイトル */
  title: string;
  /** 公開の状態 */
  status: AnnouncementStatus;
  /** 公開の開始日時（下書きは null） */
  publishAt: string | null;
  /** 公開の終了日時（終了しなければ null） */
  endAt: string | null;
  /** 版（1 から数える） */
  version: number;
  /** 最後に更新した管理者 */
  updatedBy: string;
  /** 最後に更新した日時 */
  updatedAt: string;
};

/** 規約の種類。 */
export type PolicyKind = 'terms' | 'privacy';

/** 規約の版の状態。 */
export type PolicyVersionStatus = 'draft' | 'published' | 'archived';

/** 規約の 1 つの版。 */
export type PolicyVersion = {
  /** 版（1 から数える） */
  version: number;
  /** 版の状態 */
  status: PolicyVersionStatus;
  /** 施行日（下書きは null） */
  effectiveAt: string | null;
  /** 変更の概要 */
  summary: string;
  /** 最後に更新した管理者 */
  updatedBy: string;
  /** 最後に更新した日時 */
  updatedAt: string;
};
