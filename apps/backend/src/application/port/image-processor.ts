import type { RatioBox } from '../../domain/item-analysis';

/** 画素を扱う画像の処理（#24・#35。実装は JPEG のデコード・エンコード）。 */
export interface ImageProcessor {
  /**
   * 解析に使う画像を用意する。デコードは 1 回で済ませる。
   * - image：EXIF の向きを画素に反映した JPEG（切り出しに使う）。向きが正しければ、作り直さずにそのまま返す
   * - preview：image を長辺 maxSide 以下に縮めた JPEG（AI に送る。送る量・トークン数を抑える）。縮める必要が無ければ image と同じ
   * AI と切り出しで同じ向き・同じ比率の画像を使うため、矩形は比率でやり取りする。
   */
  prepare(jpeg: Uint8Array, maxSide: number): { image: Uint8Array; preview: Uint8Array };
  /** 比率の矩形ごとに切り出した JPEG（メタデータを持たない）を作る。デコードは 1 回で済ませる。 */
  crop(jpeg: Uint8Array, boxes: readonly RatioBox[]): Uint8Array[];
}
