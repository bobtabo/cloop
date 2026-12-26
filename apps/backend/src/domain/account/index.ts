// アカウント（利用設定・認証プロバイダーの連携・退会。#27・#28・#30）。
import type { Lifestyle, Provider, Region, TemperatureTendency } from '@cloop/shared';

/** 利用設定（#20）。活動地域・ライフスタイルは未設定を許す（初回登録の直後）。 */
export type UserSettings = {
  region: Region | null;
  temperatureTendency: TemperatureTendency;
  lifestyle: Lifestyle | null;
  version: number;
};

/** 利用設定の保存（活動地域は必須）。 */
export type SettingsChange = {
  region: Region;
  temperatureTendency: TemperatureTendency;
  lifestyle: Lifestyle | null;
};

/** 連携しているプロバイダー。 */
export type ProviderLinkRecord = { provider: Provider; linkedAt: Date };

/**
 * プロバイダーの解除の結果
 * （not_linked: 連携していない、last_provider: 最後の 1 つで解除できない、user_not_found: ユーザーがいない（退会済み））。
 */
export type UnlinkResult = 'unlinked' | 'not_linked' | 'last_provider' | 'user_not_found';

/**
 * 退会したユーザーの画像・キャッシュを消すメッセージ（SQS。#30）。
 * ジョブ（Valkey に状態を持つ）とは違い、状態を持たず、ユーザー ID だけを持つ。
 */
export type AccountCleanupMessage = { kind: 'account_cleanup'; userId: number; requestId?: string };

export type { SettingsRepository } from './repository';
