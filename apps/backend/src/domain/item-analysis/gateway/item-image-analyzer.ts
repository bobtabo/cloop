// AI の呼び出し（#35「Gemini API 連携」）。用途ごとのインタフェースにし、Gemini 固有の型を Application 層に出さない。
// 実装は Infrastructure 層（Gemini API・テストとローカル用の偽物）。

/**
 * 画像から服を検出し、属性を判定する。
 * images は送る順の JPEG（向きを画素に反映済み）。番号（0 から）は応答の画像の番号と対応する。
 * 応答は AI が返した JSON のまま返す（形は domain/item-analysis の parseItemAnalysis が確かめる）:
 * `{ items: [{ name, category, color, pattern, material, thickness, size, brand,
 *   appearances: [{ image, box_2d: [上, 左, 下, 右] }], best }] }`（矩形は 0〜1000、判定できない項目は null）
 * 呼び出しの失敗・レート制限・タイムアウトは ExternalServiceError（ジョブを再試行する）。
 */
export interface ItemImageAnalyzer {
  analyze(images: readonly Uint8Array[]): Promise<unknown>;
}
