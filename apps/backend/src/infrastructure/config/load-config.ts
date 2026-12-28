/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Config, EnvSource } from './config';
import { ConfigError } from './config-error';
import { parseConfig } from './parse-config';

/**
 * Secrets Manager の秘密情報を読む関数（テストで差し替える）。
 * 値は「環境変数の名前 → 値」の JSON。
 */
export type SecretReader = (secretId: string, region: string | undefined) => Promise<Record<string, string>>;

/**
 * Secrets Manager から秘密情報を読みます（AWS だけ、SDK は必要なときだけ読み込みます）。
 *
 * @param secretId - 秘密情報の ID
 * @param region - AWS のリージョン
 * @returns 環境変数の名前と値の組
 */
export const readSecretsManager: SecretReader = async (secretId, region) => {
  const { SecretsManagerClient, GetSecretValueCommand } = await import('@aws-sdk/client-secrets-manager');
  const client = new SecretsManagerClient(region ? { region } : {});
  const result = await client.send(new GetSecretValueCommand({ SecretId: secretId }));
  if (!result.SecretString) {
    throw new ConfigError([`秘密情報 ${secretId} に文字列の値がありません`]);
  }
  const parsed: unknown = JSON.parse(result.SecretString);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new ConfigError([`秘密情報 ${secretId} は「環境変数の名前 → 値」の JSON にしてください`]);
  }
  return Object.fromEntries(Object.entries(parsed).map(([key, value]) => [key, String(value)]));
};

/**
 * 設定を読み込みます。
 * - `SECRETS_ID` があれば（AWS）、Secrets Manager の秘密情報（「環境変数の名前 → 値」の JSON）を環境変数に重ねます（#14・#29）
 * - ローカルは `.env` の値だけを使います（`SECRETS_ID` は置きません）
 *
 * @param env - 環境変数
 * @param readSecret - 秘密情報を読む関数
 * @returns 設定
 * @throws ConfigError 足りない値・誤った値があるとき
 */
export async function loadConfig(
  env: EnvSource = process.env,
  readSecret: SecretReader = readSecretsManager,
): Promise<Config> {
  const secretId = env.SECRETS_ID?.trim();
  if (!secretId) {
    return parseConfig(env);
  }
  const secrets = await readSecret(secretId, env.AWS_REGION);
  return parseConfig({ ...env, ...secrets });
}
