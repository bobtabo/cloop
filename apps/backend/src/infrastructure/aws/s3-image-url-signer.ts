import { GetObjectCommand, type S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { ImageUrlSigner } from '../../domain/image/gateway/image-url-signer';
import { s3Error } from './s3-image-storage';

/** ローカル用: S3 の署名付き URL（GET）で画像を見せる（ローカルには CloudFront が無いため。#24）。 */
export class S3ImageUrlSigner implements ImageUrlSigner {
  constructor(
    private readonly s3Public: S3Client,
    private readonly bucket: string,
  ) {}

  async sign(key: string, expiresInSeconds: number): Promise<string> {
    try {
      return await getSignedUrl(this.s3Public, new GetObjectCommand({ Bucket: this.bucket, Key: key }), {
        expiresIn: expiresInSeconds,
      });
    } catch (error) {
      throw s3Error(error);
    }
  }
}
