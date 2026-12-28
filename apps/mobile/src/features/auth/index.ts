/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

export { LoginScreen } from './components/LoginScreen';
export { PolicyLinks } from './components/PolicyLinks';
export { authorize, type AuthorizationResult, type SocialAuthorization } from './lib/authorization';
export { isProviderAvailable } from './lib/providers';
export { ProviderIcon } from './components/ProviderIcon';
export { SplashScreen } from './components/SplashScreen';
export { authProviders } from './types';
export {
  AuthSessionProvider,
  SESSION_EXPIRED_MESSAGE,
  useApi,
  useAuth,
  type AuthContextValue,
  type AuthStatus,
} from './hooks/AuthSessionProvider';
export { useSessionExpiry } from './hooks/useSessionExpiry';
export { SETUP_ROUTE } from './hooks/useLogin';
