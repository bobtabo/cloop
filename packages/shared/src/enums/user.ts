/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type CodeOf, defineEnum } from './define';

/** 体感の傾向。 */
export const TemperatureTendency = defineEnum([
  { code: 'heat_sensitive', label: '暑がり' },
  { code: 'normal', label: '普通' },
  { code: 'cold_sensitive', label: '寒がり' },
]);
export type TemperatureTendency = CodeOf<typeof TemperatureTendency>;

/** ライフスタイル。 */
export const Lifestyle = defineEnum([
  { code: 'desk_work', label: 'デスクワーク中心' },
  { code: 'active', label: '外出が多い' },
  { code: 'home', label: '在宅中心' },
]);
export type Lifestyle = CodeOf<typeof Lifestyle>;

/** 認証プロバイダー。 */
export const Provider = defineEnum([
  { code: 'google', label: 'Google' },
  { code: 'line', label: 'LINE' },
  { code: 'amazon', label: 'Amazon' },
]);
export type Provider = CodeOf<typeof Provider>;

/** 利用者の利用状態。 */
export const UserStatus = defineEnum([
  { code: 'active', label: '利用中' },
  { code: 'suspended', label: '利用停止' },
]);
export type UserStatus = CodeOf<typeof UserStatus>;

/** 利用者への、管理サイトからの操作。 */
export const UserOperationType = defineEnum([
  { code: 'suspended', label: '利用停止' },
  { code: 'unsuspended', label: '停止解除' },
  { code: 'sessions_deleted', label: '強制ログアウト' },
]);
export type UserOperationType = CodeOf<typeof UserOperationType>;
