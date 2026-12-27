/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { GetObjectCommand, type S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { ImageUrlSigner } from '../../../domain/image/gateway/image-url-signer';
import { s3Error } from './s3-image-storage';

/**
 * ローカル用に、S3 の署名付き URL（GET）で画像を見せるクラスです（ローカルには CloudFront が無いためです。#24）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class S3ImageUrlSigner implements ImageUrlSigner {
  /**
   * コンストラクタです。
   *
   * @param s3Public - 署名付き URL 用の S3 のクライアント
   * @param bucket - バケット名
   */
  constructor(
    private readonly s3Public: S3Client,
    private readonly bucket: string,
  ) {}

  /**
   * {@inheritDoc ImageUrlSigner.sign}
   */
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
