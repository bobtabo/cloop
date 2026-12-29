/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// 最初の Administrator を登録する（#230）、使い方: pnpm --filter @cloop/backend admin:bootstrap --email <メールアドレス>
// 管理サイトに 1 回ログインした（利用申請中の）アカウントを、Administrator・利用中にする
// 利用中の Administrator がいるときは動かさない（2 人目からは、管理サイト・Slack で利用承認する）
import { parseArgs } from 'node:util';

import { AdminBootstrap } from '../src/application/admin/admin-bootstrap';
import { AdminService } from '../src/application/admin/admin-service';
import { AdminBootstrapDto } from '../src/application/admin/dto/admin-bootstrap-dto';
import { ConflictError } from '../src/errors/conflict-error';
import { NotFoundError } from '../src/errors/not-found-error';
import { createLogger } from '../src/infrastructure/logging/logger';
import { connectionConfigFromEnv } from '../src/infrastructure/persistence/connection';
import { createDatabase } from '../src/infrastructure/persistence/database';
import { DrizzleTransactionRunner } from '../src/infrastructure/persistence/drizzle-transaction-runner';
import { DrizzleManagementAccountApprovalRepository } from '../src/infrastructure/persistence/repository/drizzle-management-account-approval-repository';
import { DrizzleManagementAccountRepository } from '../src/infrastructure/persistence/repository/drizzle-management-account-repository';

const { values } = parseArgs({ options: { email: { type: 'string' } } });
const email = values.email?.trim();
if (!email) {
  console.error('❌ --email に、管理サイトに 1 回ログインした Google のメールアドレスを指定してください');
  process.exit(1);
}

const database = createDatabase(connectionConfigFromEnv(process.env), { connectionLimit: 1 });
const transactions = new DrizzleTransactionRunner(database.db);
const service = new AdminService({
  accounts: new DrizzleManagementAccountRepository(transactions),
  approvals: new DrizzleManagementAccountApprovalRepository(transactions),
  now: () => new Date(),
  logger: createLogger({ level: 'warn', env: process.env.APP_ENV ?? 'local' }),
});
try {
  const account = await new AdminBootstrap(service, transactions).execute(new AdminBootstrapDto(email));
  console.log(`✅ アカウント（ID：${account.requiredId}）を Administrator にしました`);
} catch (error) {
  if (error instanceof ConflictError) {
    console.error('❌ 利用中の Administrator がすでにいます（管理サイト・Slack で利用承認してください）');
  } else if (error instanceof NotFoundError) {
    console.error('❌ このメールアドレスのアカウントがありません（先に管理サイトに 1 回ログインしてください）');
  } else {
    console.error('❌ 最初の Administrator の登録に失敗しました');
    console.error(error);
  }
  process.exitCode = 1;
} finally {
  await database.close();
}
