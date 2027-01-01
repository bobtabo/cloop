/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { BadgeTone } from '@/shared/components';

import type { AnnouncementStatus, PolicyVersionStatus } from '@cloop/shared';

/** お知らせの公開の状態の名前と色。 */
export const ANNOUNCEMENT_STATUS: Record<AnnouncementStatus, { label: string; tone: BadgeTone }> = {
  draft: { label: '下書き', tone: 'gray' },
  scheduled: { label: '公開予定', tone: 'amber' },
  published: { label: '公開中', tone: 'green' },
  ended: { label: '公開終了', tone: 'gray' },
};

/** 規約の版の状態の名前と色。 */
export const POLICY_STATUS: Record<PolicyVersionStatus, { label: string; tone: BadgeTone }> = {
  draft: { label: '下書き', tone: 'amber' },
  scheduled: { label: '適用予定', tone: 'blue' },
  published: { label: '公開中', tone: 'green' },
  archived: { label: '過去の版', tone: 'gray' },
};

/** 規約の種類の名前。 */
export const POLICY_TITLE = { terms: '利用規約', privacy: 'プライバシーポリシー' } as const;
