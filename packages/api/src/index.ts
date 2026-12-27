/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// cloop の API の共通パッケージ（#19・#127）。OpenAPI（docs/api-spec/openapi.yml）を正として、
// API の型・API クライアント・入力の検証・エラーの文言を、バックエンド・Web・スマホで共有する。
// 画面の部品・React・Node.js だけで動くコードは置かない。
export * from './client';
export type { components, operations, paths } from './generated/schema';
export * from './messages';
export * from './validation';
