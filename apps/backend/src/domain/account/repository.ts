import type { SettingsChange, UserSettings } from './index';

/** 利用設定（user_settings。#20）。 */
export interface SettingsRepository {
  /** ユーザーの利用設定（ユーザーがいなければ null）。 */
  find(userId: number): Promise<UserSettings | null>;
  /** 楽観排他ロックで保存する（version の違いは ConflictError、ユーザーがいなければ NotFoundError）。 */
  update(userId: number, change: SettingsChange, version: number, now: Date): Promise<void>;
}
