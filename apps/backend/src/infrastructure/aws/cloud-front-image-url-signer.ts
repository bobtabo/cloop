import { getSignedUrl as getCloudFrontSignedUrl } from '@aws-sdk/cloudfront-signer';
import type { ImageUrlSigner } from '../../domain/image/gateway/image-url-signer';

/** AWS 用: CloudFront の署名付き URL で画像を見せる（バケットは CloudFront の OAC からだけ読める。#24）。 */
export class CloudFrontImageUrlSigner implements ImageUrlSigner {
  constructor(
    private readonly options: { domain: string; keyPairId: string; privateKey: string },
    private readonly now: () => Date = () => new Date(),
  ) {}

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
