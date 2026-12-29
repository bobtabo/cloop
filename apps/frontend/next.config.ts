/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { NextConfig } from 'next';

// 静的エクスポートで配信する（#56 のビルドのジョブ）
const nextConfig: NextConfig = {
  output: 'export',
};

export default nextConfig;
