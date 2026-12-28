/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AppError } from '../support/errors/app-error';

/**
 * 外部サービスのエラー（503 `service_unavailable`）のクラスです。
 * 外部のレート制限は 429（`too_many_requests`）にします。
 * Infrastructure は、外部 API・DB のライブラリの例外をそのまま上に出さず、これに変換します（#33）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ExternalServiceError extends AppError {
  readonly kind: 'external_service' | 'rate_limited';

  /**
   * コンストラクタです。
   *
   * @param service - 外部サービスの名前
   * @param options - レート制限か・エラーの説明・原因のエラー
   */
  constructor(
    readonly service: string,
    options: { rateLimited?: boolean; message?: string; cause?: unknown } = {},
  ) {
    super(options.rateLimited ? 'too_many_requests' : 'service_unavailable', options.message ?? service, {
      cause: options.cause,
    });
    this.kind = options.rateLimited ? 'rate_limited' : 'external_service';
  }
}
