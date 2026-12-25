// Lambda 用にバックエンドをまとめる（API: dist/lambda/index.mjs、ワーカー: dist/worker/index.mjs）。
// 使い方: node scripts/build-lambda.mjs [--watch]
//   --watch を付けると、ソースの変更を監視して作り直す（LocalStack のホットリロードと組み合わせる）。
import { context } from 'esbuild';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const watch = process.argv.includes('--watch');

const ctx = await context({
  absWorkingDir: root,
  entryPoints: [
    { in: 'src/lambda.ts', out: 'lambda/index' },
    { in: 'src/worker.ts', out: 'worker/index' },
  ],
  outdir: 'dist',
  outExtension: { '.js': '.mjs' },
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  sourcemap: true,
  // コールドスタートの読み込みを軽くする。ログのエラーの名前（クラス名）は残す
  minify: true,
  keepNames: true,
  // Secrets Manager は AWS だけで使い、遅れて読み込むため、Lambda の実行環境に入っている SDK を使う。
  // S3・SQS などの SDK は、実行環境に入っていない部品（署名付き POST・CloudFront の署名）もあり、版を揃えるためにまとめる
  external: ['@aws-sdk/client-secrets-manager'],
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
