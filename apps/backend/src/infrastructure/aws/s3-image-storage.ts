import {
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectVersionsCommand,
  NoSuchKey,
  type ObjectIdentifier,
  PutObjectCommand,
  type S3Client,
} from '@aws-sdk/client-s3';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getSignedUrl as getCloudFrontSignedUrl } from '@aws-sdk/cloudfront-signer';

import type { ImageStorage, UploadPost } from '../../domain/image/gateway/image-storage';
import type { ImageUrlSigner } from '../../domain/image/gateway/image-url-signer';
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
      await this.deleteObjects(keys.slice(start, start + 1000).map((Key) => ({ Key })));
    }
  }

  async deletePrefix(prefix: string): Promise<number> {
    if (!prefix.endsWith('/')) throw new Error(`接頭辞は / で終えてください: ${prefix}`);
    let deleted = 0;
    let keyMarker: string | undefined;
    let versionIdMarker: string | undefined;
    // バージョンを使っていなくても、ListObjectVersions は今のオブジェクトを返す（VersionId は null）
    for (;;) {
      let page;
      try {
        page = await this.clients.s3.send(
          new ListObjectVersionsCommand({
            Bucket: this.bucket,
            Prefix: prefix,
            KeyMarker: keyMarker,
            VersionIdMarker: versionIdMarker,
          }),
        );
      } catch (error) {
        throw s3Error(error);
      }
      const objects: ObjectIdentifier[] = [...(page.Versions ?? []), ...(page.DeleteMarkers ?? [])].flatMap((v) =>
        v.Key ? [{ Key: v.Key, VersionId: v.VersionId }] : [],
      );
      // 1 ページは 1,000 件まで（DeleteObjects の上限と同じ）。バージョンと削除マーカーを合わせると超えることがある
      for (let start = 0; start < objects.length; start += 1000) {
        await this.deleteObjects(objects.slice(start, start + 1000));
      }
      deleted += objects.length;
      if (!page.IsTruncated) return deleted;
      keyMarker = page.NextKeyMarker;
      versionIdMarker = page.NextVersionIdMarker;
    }
  }

  private async deleteObjects(objects: ObjectIdentifier[]): Promise<void> {
    if (objects.length === 0) return;
    try {
      const result = await this.clients.s3.send(
        new DeleteObjectsCommand({ Bucket: this.bucket, Delete: { Objects: objects, Quiet: true } }),
      );
      if (result.Errors && result.Errors.length > 0) {
        throw new Error(`DeleteObjects failed: ${result.Errors.map((e) => e.Code).join(',')}`);
      }
    } catch (error) {
      throw s3Error(error);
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
