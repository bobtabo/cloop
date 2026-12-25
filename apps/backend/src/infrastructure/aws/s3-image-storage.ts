import { DeleteObjectsCommand, GetObjectCommand, NoSuchKey, PutObjectCommand, type S3Client } from '@aws-sdk/client-s3';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getSignedUrl as getCloudFrontSignedUrl } from '@aws-sdk/cloudfront-signer';

import type { ImageStorage, ImageUrlSigner, UploadPost } from '../../application/port/image-storage';
import { ExternalServiceError } from '../../domain/error';

const s3Error = (error: unknown) => new ExternalServiceError('s3', { cause: error });

/** S3 の画像の保存先（#24。非公開のバケット）。 */
export class S3ImageStorage implements ImageStorage {
  constructor(
    private readonly clients: { s3: S3Client; s3Public: S3Client },
    private readonly bucket: string,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async createUploadPost(
    key: string,
    options: { contentType: string; maxBytes: number; expiresInSeconds: number },
  ): Promise<UploadPost> {
    const expiresAt = new Date(this.now().getTime() + options.expiresInSeconds * 1000);
    try {
      const { url, fields } = await createPresignedPost(this.clients.s3Public, {
        Bucket: this.bucket,
        Key: key,
        // 形式とサイズの上限を条件に含める（#24）。キーは固定し、ほかのキーには送れない
        Conditions: [
          ['content-length-range', 1, options.maxBytes],
          ['eq', '$Content-Type', options.contentType],
        ],
        Fields: { 'Content-Type': options.contentType },
        Expires: options.expiresInSeconds,
      });
      return { url, fields, expiresAt };
    } catch (error) {
      throw s3Error(error);
    }
  }

  async read(key: string): Promise<Uint8Array | null> {
    try {
      const response = await this.clients.s3.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
      return response.Body ? await response.Body.transformToByteArray() : null;
    } catch (error) {
      if (error instanceof NoSuchKey) return null;
      throw s3Error(error);
    }
  }

  async write(key: string, body: Uint8Array, contentType: string): Promise<void> {
    try {
      await this.clients.s3.send(
        new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: contentType }),
      );
    } catch (error) {
      throw s3Error(error);
    }
  }

  async delete(keys: readonly string[]): Promise<void> {
    // DeleteObjects は 1 回で 1,000 件まで
    for (let start = 0; start < keys.length; start += 1000) {
      const chunk = keys.slice(start, start + 1000);
      try {
        const result = await this.clients.s3.send(
          new DeleteObjectsCommand({
            Bucket: this.bucket,
            Delete: { Objects: chunk.map((Key) => ({ Key })), Quiet: true },
          }),
        );
        if (result.Errors && result.Errors.length > 0) {
          throw new Error(`DeleteObjects failed: ${result.Errors.map((e) => e.Code).join(',')}`);
        }
      } catch (error) {
        throw s3Error(error);
      }
    }
  }
}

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
