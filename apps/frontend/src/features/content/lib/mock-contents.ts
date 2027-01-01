/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AnnouncementRow, PolicyKind, PolicyVersion } from '../types/content';

/** 一覧に出す、仮のお知らせ。 */
export const MOCK_ANNOUNCEMENTS: readonly AnnouncementRow[] = [
  {
    id: 12,
    title: '1 月 10 日（日）2:00〜4:00 にメンテナンスを行います',
    status: 'scheduled',
    publishAt: '2027/01/05 10:00',
    endAt: '2027/01/10 04:00',
    version: 1,
    updatedBy: '管理 太郎',
    updatedAt: '2026/12/31 15:20',
  },
  {
    id: 11,
    title: '新年のごあいさつと、冬のコーディネートの提案のお知らせ',
    status: 'published',
    publishAt: '2027/01/01 00:00',
    endAt: '2027/01/15 23:59',
    version: 2,
    updatedBy: '運用 花子',
    updatedAt: '2026/12/30 18:04',
  },
  {
    id: 10,
    title: '利用規約を改定します（2027 年 2 月 1 日から）',
    status: 'draft',
    publishAt: null,
    endAt: null,
    version: 3,
    updatedBy: '運用 花子',
    updatedAt: '2026/12/29 11:42',
  },
  {
    id: 9,
    title: 'LINE でログインできるようになりました',
    status: 'published',
    publishAt: '2026/12/15 12:00',
    endAt: null,
    version: 1,
    updatedBy: '管理 太郎',
    updatedAt: '2026/12/15 11:58',
  },
  {
    id: 8,
    title: '12 月 3 日に発生した、ログインできない不具合について',
    status: 'ended',
    publishAt: '2026/12/03 18:30',
    endAt: '2026/12/10 23:59',
    version: 2,
    updatedBy: '管理 太郎',
    updatedAt: '2026/12/04 09:12',
  },
];

/** 仮の規約の版（種類ごと）。 */
export const MOCK_POLICY_VERSIONS: Readonly<Record<PolicyKind, readonly PolicyVersion[]>> = {
  terms: [
    {
      version: 3,
      status: 'draft',
      effectiveAt: null,
      summary: '退会の手続きと、利用停止の条件を追加',
      updatedBy: '運用 花子',
      updatedAt: '2026/12/29 11:30',
    },
    {
      version: 2,
      status: 'published',
      effectiveAt: '2026/11/01',
      summary: 'LINE・Amazon でのログインを追加',
      updatedBy: '管理 太郎',
      updatedAt: '2026/10/20 14:00',
    },
    {
      version: 1,
      status: 'archived',
      effectiveAt: '2026/06/01',
      summary: '初版',
      updatedBy: '管理 太郎',
      updatedAt: '2026/05/25 10:00',
    },
  ],
  privacy: [
    {
      version: 2,
      status: 'published',
      effectiveAt: '2026/11/01',
      summary: 'ログインに使うサービスから受け取る情報を追加',
      updatedBy: '管理 太郎',
      updatedAt: '2026/10/20 14:10',
    },
    {
      version: 1,
      status: 'archived',
      effectiveAt: '2026/06/01',
      summary: '初版',
      updatedBy: '管理 太郎',
      updatedAt: '2026/05/25 10:05',
    },
  ],
};

/** 編集の画面に出す、仮の本文（見出しと段落）。 */
export const MOCK_BODY: readonly { heading: string; text: string }[] = [
  { heading: '第 1 条（適用）', text: 'この規約は、cloop（以下「本サービス」）の利用に関する条件を定めるものです。' },
  {
    heading: '第 2 条（アカウント）',
    text: '利用者は、Google・LINE・Amazon のいずれかのアカウントでログインして、本サービスを利用します。',
  },
  {
    heading: '第 3 条（利用停止）',
    text: '運営者は、利用者が次のいずれかに当たるときは、事前に知らせることなく、利用を停止できます。',
  },
];
