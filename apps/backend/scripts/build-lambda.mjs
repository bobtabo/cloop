// Lambda 用にバックエンドを 1 ファイルへまとめる。
// 使い方: node scripts/build-lambda.mjs [--watch]
//   --watch を付けると、ソースの変更を監視して作り直す（LocalStack のホットリロードと組み合わせる）。
import { context } from 'esbuild';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const watch = process.argv.includes('--watch');

const ctx = await context({
  absWorkingDir: root,
  entryPoints: ['src/lambda.ts'],
  outfile: 'dist/lambda/index.mjs',
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  sourcemap: true,
  // Lambda の Node.js の実行環境に入っている AWS SDK はまとめない（容量を抑えるため）
  external: ['@aws-sdk/*'],
  // CommonJS のパッケージ（mysql2・ioredis）が Node.js の組み込みモジュールを require できるようにする
  // （ESM にまとめると require が無く、「Dynamic require of "events" is not supported」になるため）
  banner: {
    js: "import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);",
  },
  logLevel: 'info',
});

if (watch) {
  await ctx.watch();
} else {
  await ctx.rebuild();
  await ctx.dispose();
}
