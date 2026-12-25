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
  logLevel: 'info',
});

if (watch) {
  await ctx.watch();
} else {
  await ctx.rebuild();
  await ctx.dispose();
}
