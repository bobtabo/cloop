/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type CodeOf, defineEnum } from './define';

/** お知らせの公開の状態。 */
export const AnnouncementStatus = defineEnum([
  { code: 'draft', label: '下書き' },
  { code: 'scheduled', label: '公開予定' },
  { code: 'published', label: '公開中' },
  { code: 'ended', label: '公開終了' },
]);
export type AnnouncementStatus = CodeOf<typeof AnnouncementStatus>;

/** 利用規約・プライバシーポリシーの種類。 */
export const PolicyKind = defineEnum([
  { code: 'terms', label: '利用規約' },
  { code: 'privacy', label: 'プライバシーポリシー' },
]);
export type PolicyKind = CodeOf<typeof PolicyKind>;

/** 利用規約・プライバシーポリシーの版の状態。 */
export const PolicyVersionStatus = defineEnum([
  { code: 'draft', label: '下書き' },
  { code: 'scheduled', label: '適用予定' },
  { code: 'published', label: '適用中' },
  { code: 'archived', label: '過去の版' },
]);
export type PolicyVersionStatus = CodeOf<typeof PolicyVersionStatus>;
