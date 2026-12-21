export const authProviders = ['Google', 'LINE', 'Amazon', 'Facebook', 'X'] as const;

/** ソーシャルログインのプロバイダー。 */
export type AuthProvider = (typeof authProviders)[number];
