/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// ログインの状態の管理（#28）と、ソーシャルログインの画面・流れ（#25）
export { AuthCallback, SETUP_PATH } from './components/AuthCallback';
export { PolicyLinks } from './components/PolicyLinks';
export { ProviderButtons } from './components/ProviderButtons';
export { RequireAuth } from './components/RequireAuth';
export { LoginScreen } from './components/LoginScreen';
export { LogoutButton } from './components/LogoutButton';
export {
  AuthProvider,
  SESSION_EXPIRED_MESSAGE,
  useApi,
  useAuth,
  type AuthContextValue,
  type AuthStatus,
} from './hooks/AuthProvider';
export { useAuthorization, type AuthorizationState } from './hooks/useAuthorization';
export { isProviderAvailable } from './lib/providers';
