import type { NextConfig } from 'next';

// 静的エクスポートで配信する（#56 のビルドのジョブ）
const nextConfig: NextConfig = {
  output: 'export',
};

export default nextConfig;
