import { Provider } from '@cloop/shared';
import { and, desc, eq, gt, isNull } from 'drizzle-orm';

import type { RefreshTokenRecord, RefreshTokenRepository } from '../../domain/auth';
import { refreshTokens } from '../model/schema';
import type { DrizzleTransactionRunner } from './database';

/** リフレッシュトークンの DB のリポジトリ（#28）。 */
export class DrizzleRefreshTokenRepository implements RefreshTokenRepository {
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  async create(record: {
    userId: number;
    familyId: string;
    tokenHash: string;
    provider: Provider;
    expiresAt: Date;
  }): Promise<void> {
    await this.transactions.executor().insert(refreshTokens).values(record);
  }

  async findByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    const [row] = await this.transactions
      .executor()
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, tokenHash))
      .limit(1);
    if (!row) return null;
    if (!Provider.is(row.provider)) throw new Error(`refresh_tokens.provider が区分値ではありません: ${row.provider}`);
    return {
      id: row.id,
      userId: row.userId,
      familyId: row.familyId,
      provider: row.provider,
      expiresAt: row.expiresAt,
      usedAt: row.usedAt,
      revokedAt: row.revokedAt,
    };
  }

  async lockFamily(userId: number, familyId: string): Promise<boolean> {
    const rows = await this.transactions
      .executor()
      .select({ revokedAt: refreshTokens.revokedAt })
      .from(refreshTokens)
      .where(and(eq(refreshTokens.userId, userId), eq(refreshTokens.familyId, familyId)))
      .for('update');
    return rows.length > 0 && rows.every((row) => row.revokedAt === null);
  }

  async markUsed(id: number, now: Date): Promise<boolean> {
    const [result] = await this.transactions
      .executor()
      .update(refreshTokens)
      .set({ usedAt: now })
      .where(and(eq(refreshTokens.id, id), isNull(refreshTokens.usedAt)));
    return result.affectedRows === 1;
  }

  async revokeFamily(userId: number, familyId: string, now: Date): Promise<void> {
    await this.transactions
      .executor()
      .update(refreshTokens)
      .set({ revokedAt: now })
      .where(
        and(eq(refreshTokens.userId, userId), eq(refreshTokens.familyId, familyId), isNull(refreshTokens.revokedAt)),
      );
  }

  async findLatestActiveProvider(userId: number, now: Date): Promise<Provider | null> {
    // 置き換えるたびに新しい行を作るため、ID がいちばん大きい行が、最後にログイン・リフレッシュした系列
    const [row] = await this.transactions
      .executor()
      .select({ provider: refreshTokens.provider })
      .from(refreshTokens)
      .where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt), gt(refreshTokens.expiresAt, now)))
      .orderBy(desc(refreshTokens.id))
      .limit(1);
    return row && Provider.is(row.provider) ? row.provider : null;
  }
}
