// マイグレーションの生成し忘れを確かめる（#22）。使い方: pnpm --filter @cloop/backend db:check
// drizzle-kit generate を動かし、出力が「No schema changes」であることを確かめる。
// drizzle-kit は名前の変更の確認を非対話の環境で求めると、エラーでも終了コード 0 を返すため、出力のメッセージで判定する。
import { spawnSync } from 'node:child_process';

const result = spawnSync('pnpm', ['exec', 'drizzle-kit', 'generate'], { encoding: 'utf8', env: process.env });
const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
if (result.status === 0 && /No schema changes/.test(output)) {
  console.log('✅ マイグレーションはスキーマと一致しています');
} else {
  console.error(output);
  console.error(
    '❌ マイグレーションがスキーマと一致しません。pnpm --filter @cloop/backend db:generate --name <変更内容> を実行してコミットしてください',
  );
  process.exit(1);
}
