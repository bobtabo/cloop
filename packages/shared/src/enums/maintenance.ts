/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type CodeOf, defineEnum } from './define';

/** メンテナンスの状態。 */
export const MaintenanceStatus = defineEnum([
  { code: 'scheduled', label: '予約' },
  { code: 'running', label: 'メンテナンス中' },
  { code: 'finished', label: '終了' },
  { code: 'cancelled', label: '取り消し' },
]);
export type MaintenanceStatus = CodeOf<typeof MaintenanceStatus>;
