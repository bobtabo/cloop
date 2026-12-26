/** 画像を表示するための、有効期限の短い署名付き URL を作る（AWS は CloudFront、ローカルは S3。#24）。 */
export interface ImageUrlSigner {
  sign(key: string, expiresInSeconds: number): Promise<string>;
}
