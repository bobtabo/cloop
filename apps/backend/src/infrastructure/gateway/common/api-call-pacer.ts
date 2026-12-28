/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createHash } from 'node:crypto';

import { ExternalServiceError } from '../../../errors/external-service-error';
import type { RateLimitStore } from '../../../support/cache/rate-limit-store';
import type { Logger } from '../../../support/logging/logger';

/**
 * 指定した時間だけ待ちます。
 *
 * @param ms - 待つ時間（ミリ秒）
 * @returns 待ち終わったら解決する Promise
 */
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * 間隔を空けるときに待つ時間（ミリ秒）。
 * 1 秒に 1 回の制限に合わせる。
 */
const WAIT_MS = 1_000;

/**
 * アプリ ID ごとの呼び出しの間隔を管理するクラスです（#35、楽天市場・Yahoo!ショッピングは、アプリ ID ごとに 1 秒に 1 回程度）。
 * 1 秒の枠の中で、ほかの呼び出しがあれば 1 回だけ待ち、それでも空かなければ 429 にします。
 * Valkey が使えなければ管理せずに呼びます（外部の 429 はそのまま返します）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ApiCallPacer {
  /**
   * コンストラクタです。
   *
   * @param store - 呼び出しの数え先
   * @param logger - ロガー
   * @param wait - 待つ関数（テストで差し替える）
   */
  constructor(
    private readonly store: RateLimitStore,
    private readonly logger: Logger,
    private readonly wait: (ms: number) => Promise<unknown> = sleep,
  ) {}

  /**
   * 呼び出しの枠を取ります（空いていなければ 1 回だけ待ちます）。
   *
   * @param service - 外部サービスの名前
   * @param appId - アプリ ID
   * @throws ExternalServiceError 待っても枠が空かないとき（429）
   */
  async acquire(service: string, appId: string): Promise<void> {
    // アプリ ID はキーにそのまま出さない
    const key = `api-pace:${service}:${createHash('sha256').update(appId).digest('hex').slice(0, 16)}`;
    try {
      if ((await this.store.hit(key, 1)) === 1) return;
      await this.wait(WAIT_MS);
      if ((await this.store.hit(key, 1)) === 1) return;
    } catch (error) {
      this.logger.warn('api_pace_unavailable', { service, error });
      return;
    }
    throw new ExternalServiceError(service, { rateLimited: true, message: `${service} call pace exceeded` });
  }
}
