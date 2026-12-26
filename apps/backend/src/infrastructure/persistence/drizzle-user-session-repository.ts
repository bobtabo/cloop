import { Provider } from '@cloop/shared';
import { eq } from 'drizzle-orm';

import { UserSession } from '../../domain/user/entity/user-session';
import type { UserSessionRepository } from '../../domain/user/repository/user-session-repository';
import { userSessions } from '../model';
import type { DrizzleTransactionRunner } from './database';
import { enumOf } from './enum';

type Row = typeof userSessions.$inferSelect;

const toEntity = (row: Row) =>
  new UserSession({ ...row, provider: enumOf(Provider, row.provider, 'user_sessions.provider') });

/** ログイン状態（user_sessions）の DB のリポジトリ。 */
export class DrizzleUserSessionRepository implements UserSessionRepository {
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  private get db() {
    return this.transactions.executor();
  }

  async findByTokenHash(tokenHash: string): Promise<UserSession | null> {
    const [row] = await this.db.select().from(userSessions).where(eq(userSessions.tokenHash, tokenHash)).limit(1);
    return row ? toEntity(row) : null;
  }

  async save(session: UserSession): Promise<void> {
    await this.db
      .insert(userSessions)
      .values({
        userId: session.userId,
        tokenHash: session.tokenHash,
        provider: session.provider,
        expiresAt: session.expiresAt,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
      })
      .onDuplicateKeyUpdate({
        set: {
          userId: session.userId,
          provider: session.provider,
          expiresAt: session.expiresAt,
          updatedAt: session.updatedAt,
        },
      });
  }

  async update(session: UserSession): Promise<void> {
    await this.db
      .update(userSessions)
      .set({ expiresAt: session.expiresAt, updatedAt: session.updatedAt })
      .where(eq(userSessions.tokenHash, session.tokenHash));
  }

  async deleteByTokenHash(tokenHash: string): Promise<void> {
    await this.db.delete(userSessions).where(eq(userSessions.tokenHash, tokenHash));
  }
}
