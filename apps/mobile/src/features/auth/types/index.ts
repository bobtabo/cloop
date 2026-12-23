export const authProviders = ['Google', 'LINE', 'Amazon'] as const;

/** ソーシャルログインのプロバイダー。 */
export type AuthProvider = (typeof authProviders)[number];
