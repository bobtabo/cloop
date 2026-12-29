/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type CodeOf, defineEnum } from './define';

/** 管理サイトのアカウントの権限。 */
export const ManagementRole = defineEnum([
  { code: 'guest', label: 'ゲスト' },
  { code: 'operator', label: 'オペレーター' },
  { code: 'administrator', label: '管理者' },
]);
export type ManagementRole = CodeOf<typeof ManagementRole>;

/** 管理サイトのアカウントの利用状態。 */
export const ManagementAccountStatus = defineEnum([
  { code: 'pending', label: '利用申請中' },
  { code: 'active', label: '利用中' },
  { code: 'rejected', label: '拒否' },
  { code: 'suspended', label: '停止' },
]);
export type ManagementAccountStatus = CodeOf<typeof ManagementAccountStatus>;

/** 利用承認の結果。 */
export const ApprovalResult = defineEnum([
  { code: 'approved', label: '承認' },
  { code: 'rejected', label: '拒否' },
]);
export type ApprovalResult = CodeOf<typeof ApprovalResult>;

/** 利用承認を操作した場所。 */
export const ApprovalChannel = defineEnum([
  { code: 'admin_site', label: '管理サイト' },
  { code: 'slack', label: 'Slack' },
  { code: 'bootstrap', label: '最初の Administrator の登録' },
]);
export type ApprovalChannel = CodeOf<typeof ApprovalChannel>;
