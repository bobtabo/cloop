/** 画像の中身が受け付けられない（JPEG でない・壊れている）。 */
export class InvalidImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidImageError';
  }
}
