/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// AI の呼び出し（#35「Gemini API 連携」）。用途ごとのインタフェースにし、Gemini 固有の型を Application 層に出さない。
// 実装は Infrastructure 層（Gemini API・テストとローカル用の偽物）。

/**
 * AI 画像解析のインターフェースです。
 *
 * 画像から服を検出し、属性を判定します。
 * 呼び出しの失敗・レート制限・タイムアウトは ExternalServiceError にします（ジョブを再試行します）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface ItemImageAnalyzer {
  /**
   * 画像を AI に送り、検出した服と属性を返します。
   *
   * 応答は AI が返した JSON のまま返します（形は parseItemAnalysis が確かめます）。
   * `{ items: [{ name, category, color, pattern, material, thickness, size, brand, appearances: [{ image, box_2d: [上, 左, 下, 右] }], best }] }`
   * （矩形は 0〜1000、判定できない項目は null）
   *
   * @param images - 送る順の JPEG（向きを画素に反映済み）。番号（0 から）は応答の画像の番号と対応する
   * @returns AI の応答の JSON
   * @throws ExternalServiceError 呼び出しに失敗したとき・レート制限・タイムアウト
   */
  analyze(images: readonly Uint8Array[]): Promise<unknown>;
}
