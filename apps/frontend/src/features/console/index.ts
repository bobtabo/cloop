/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

export { ConsoleLayout } from './components/ConsoleLayout';
export { useAdminAccount } from './hooks/useAdminAccount';
export { directPathOf, groupIdForPath, MENU_GROUPS, menuGroupsFor, requiredRoleForPath } from './lib/menu';
export { hasRole } from './lib/role';
export type { MenuGroup, MenuLeaf } from './types/menu';
