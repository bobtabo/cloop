/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { getSignedUrl as getCloudFrontSignedUrl } from '@aws-sdk/cloudfront-signer';
import type { ImageUrlSigner } from '../../../domain/image/gateway/image-url-signer';

/**
 * AWS 用に、CloudFront の署名付き URL で画像を見せるクラスです（バケットは CloudFront の OAC からだけ読めます、#24）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class CloudFrontImageUrlSigner implements ImageUrlSigner {
  /**
   * コンストラクタです。
   *
   * @param options - CloudFront のドメイン・キーペア ID・秘密鍵
   * @param now - 現在の日時
   */
  constructor(
    private readonly options: { domain: string; keyPairId: string; privateKey: string },
    private readonly now: () => Date = () => new Date(),
  ) {}

  /**
   * {@inheritDoc ImageUrlSigner.sign}
   */
  sign(key: string, expiresInSeconds: number): Promise<string> {
    const url = `https://${this.options.domain}/${key.split('/').map(encodeURIComponent).join('/')}`;
    return Promise.resolve(
      getCloudFrontSignedUrl({
        url,
        keyPairId: this.options.keyPairId,
        privateKey: this.options.privateKey,
        dateLessThan: new Date(this.now().getTime() + expiresInSeconds * 1000).toISOString(),
      }),
    );
  }
}
