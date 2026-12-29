/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

export { ConsoleLayout } from './components/ConsoleLayout';
export { SectionScreen } from './components/SectionScreen';
export { useAdminAccount } from './hooks/useAdminAccount';
export { findPage, groupIdForPath, MENU_GROUPS, menuGroupsFor, requiredRoleForPath } from './lib/menu';
export { hasRole } from './lib/role';
export type { AdminAccount } from './types/admin-account';
export type { MenuGroup, MenuLeaf, MenuPage } from './types/menu';
