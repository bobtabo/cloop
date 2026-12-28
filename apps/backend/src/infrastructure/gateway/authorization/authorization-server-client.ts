/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AuthorizationServer } from '../../../domain/user/gateway/authorization-server';
import type { Logger } from '../../../support/logging/logger';
import { ExternalServiceError } from '../../../errors/external-service-error';
import type { ExternalFetch } from '../common/external-fetch';

/**
 * 認可サーバーの設定。
 * accessToken はクライアントのアクセストークン（秘密情報、バックエンドだけが持つ）。
 */
export type AuthServerOptions = {
  baseUrl: string;
  /** クライアント識別名（JWT の aud、検証 API のパス）。 */
  clientIdentifier: string;
  accessToken: string;
};

const SERVICE = 'auth_server';
/**
 * 1 回の呼び出しのタイムアウト。
 * 同期の API（API Gateway の 29 秒）に、再試行を含めて収める。
 */
const TIMEOUT_MS = 5_000;
/** 一時的な失敗の再試行の回数（どちらも GET で、繰り返しても結果は変わらない）。 */
const RETRIES = 1;

type IssueResponse = { token?: unknown };
/**
 * 検証の応答。
 * Payload をそのまま返す実装（sub）と、member に入れて返す実装がある。
 */
type VerifyResponse = { sub?: unknown; member?: unknown };

/**
 * 値が空でない文字列かを判定します。
 *
 * @param value - 値
 * @returns 空でない文字列なら true
 */
const nonEmpty = (value: unknown): value is string => typeof value === 'string' && value !== '';

/**
 * 認可サーバー（Gate）の API を呼ぶクライアントクラスです。
 * どちらも、クライアントのアクセストークンを Bearer で送ります。
 * ログインのときだけ呼びます。
 * 失敗はすべて ExternalServiceError（ログインを 503 にする）にします。
 * アクセストークン・クライアント識別名の誤りは、ログに error を出します。
 * - 発行（GET /api/gate/issue?member=...）：会員 ID には cloop のユーザー ID を渡します（メールアドレスなどの個人情報は渡しません）
 * - 検証（GET /api/gate/client/{identifier}/verify?token=...）：会員 ID を受け取ります
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AuthorizationServerClient implements AuthorizationServer {
  private readonly base: string;
  private readonly headers: Record<string, string>;

  /**
   * コンストラクタです。
   *
   * @param deps - 外部 API の呼び出し・ロガー
   * @param options - 認可サーバーの URL・クライアント識別名・アクセストークン
   */
  constructor(
    private readonly deps: { fetch: ExternalFetch; logger: Logger },
    private readonly options: AuthServerOptions,
  ) {
    this.base = options.baseUrl.replace(/\/+$/, '');
    this.headers = { Authorization: `Bearer ${options.accessToken}`, Accept: 'application/json' };
  }

  /**
   * {@inheritDoc AuthorizationServer.issue}
   */
  async issue(userId: number): Promise<string> {
    const response = await this.call('/api/gate/issue', { member: String(userId) });
    if (!response.ok) throw this.misconfigured('issue', response.status);
    const body = (await response.json().catch(() => null)) as IssueResponse | null;
    if (!nonEmpty(body?.token)) throw this.misconfigured('issue', response.status);
    return body.token;
  }

  /**
   * {@inheritDoc AuthorizationServer.verify}
   */
  async verify(token: string): Promise<{ memberId: string }> {
    const path = `/api/gate/client/${encodeURIComponent(this.options.clientIdentifier)}/verify`;
    const response = await this.call(path, { token });
    if (!response.ok) throw this.misconfigured('verify', response.status);
    const body = (await response.json().catch(() => null)) as VerifyResponse | null;
    const memberId = nonEmpty(body?.sub) ? body.sub : body?.member;
    if (!nonEmpty(memberId)) throw this.misconfigured('verify', response.status);
    return { memberId };
  }

  /**
   * 認可サーバーの API を、アクセストークンを付けて呼びます。
   *
   * @param path - API のパス
   * @param query - クエリパラメーター
   * @returns 応答
   */
  private call(path: string, query: Record<string, string>): Promise<Response> {
    const url = new URL(`${this.base}${path}`);
    for (const [name, value] of Object.entries(query)) url.searchParams.set(name, value);
    return this.deps.fetch(
      url,
      { method: 'GET', headers: this.headers },
      { service: SERVICE, timeoutMs: TIMEOUT_MS, retries: RETRIES },
    );
  }

  /**
   * cloop の登録の誤り（アクセストークン・クライアント識別名）を、ログに error を出してエラーにします。
   *
   * @param operation - 呼んだ操作（issue・verify）
   * @param status - 応答のステータス
   * @returns 外部サービスのエラー
   */
  private misconfigured(operation: string, status: number): ExternalServiceError {
    this.deps.logger.error('auth_server_misconfigured', { operation, status });
    return new ExternalServiceError(SERVICE, { message: `${operation} responded ${status}` });
  }
}
