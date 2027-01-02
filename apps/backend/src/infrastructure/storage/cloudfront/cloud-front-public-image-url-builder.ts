/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { PublicImageUrlBuilder } from '../../../domain/image/gateway/public-image-url-builder';

/**
 * CloudFront の公開のパス（`public/*`、署名を求めない）の URL を作るクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class CloudFrontPublicImageUrlBuilder implements PublicImageUrlBuilder {
  /**
   * コンストラクタです。
   *
   * @param domain - CloudFront のドメイン
   */
  constructor(private readonly domain: string) {}

  /**
   * {@inheritDoc PublicImageUrlBuilder.url}
   */
  url(key: string): Promise<string> {
    return Promise.resolve(`https://${this.domain}/${key.split('/').map(encodeURIComponent).join('/')}`);
  }
}
