/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { NextConfig } from 'next';

// 静的エクスポートで配信する（#56 のビルドのジョブ）
const nextConfig: NextConfig = {
  output: 'export',
  // 共通パッケージは TypeScript のソースのまま公開しているため、Next.js で変換する
  transpilePackages: ['@cloop/api', '@cloop/shared'],
};

export default nextConfig;
