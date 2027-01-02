/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ImageUrlSigner } from '../../../domain/image/gateway/image-url-signer';
import type { PublicImageUrlBuilder } from '../../../domain/image/gateway/public-image-url-builder';

/** 署名付き URL の有効期限（公開中のコンテンツの応答のキャッシュより十分に長くする）。 */
const EXPIRES_IN_SECONDS = 60 * 60;

/**
 * CloudFront の無いローカル・テストで、公開の場所の画像を S3 の署名付き URL で代わりに見せるクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class S3PublicImageUrlBuilder implements PublicImageUrlBuilder {
  /**
   * コンストラクタです。
   *
   * @param signer - S3 の署名付き URL
   */
  constructor(private readonly signer: ImageUrlSigner) {}

  /**
   * {@inheritDoc PublicImageUrlBuilder.url}
   */
  url(key: string): Promise<string> {
    return this.signer.sign(key, EXPIRES_IN_SECONDS);
  }
}
