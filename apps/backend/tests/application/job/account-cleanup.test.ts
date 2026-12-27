/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { User } from '../../../src/domain/user/entity/user';
import { MemoryImageStorage } from '../../helpers/fakes';
import { captureLogger } from '../../helpers/test-helpers';
import type { AccountCleanupMessage } from '../../../src/domain/job';
import { AccountCleanup } from '../../../src/application/job/account-cleanup';
import { AccountCleanupService } from '../../../src/application/job/account-cleanup-service';
import { AccountCleanupDto } from '../../../src/application/job/dto/account-cleanup-dto';

function setup(options: { exists?: boolean; failStorage?: boolean } = {}) {
  const { logger, lines } = captureLogger();
  const storage = new MemoryImageStorage();
  const deletedKeysOf: number[] = [];
  if (options.failStorage) storage.deletePrefix = () => Promise.reject(new Error('s3 down'));
  const worker = new AccountCleanup(
    new AccountCleanupService({
      users: { findById: () => Promise.resolve(options.exists ? User.create(new Date()) : null) },
      storage,
      cache: {
        deleteUserKeys: (userId) => {
          deletedKeysOf.push(userId);
          return Promise.resolve(3);
        },
      },
    }),
    logger,
    { maxReceiveCount: 3, retryDelaySeconds: () => 30 },
  );
  const cleanup = (m: AccountCleanupMessage, receiveCount: number) =>
    worker.execute(new AccountCleanupDto(m, receiveCount));
  return { cleanup, storage, lines, deletedKeysOf };
}

const message = { kind: 'account_cleanup' as const, userId: 7 };

describe('退会の後片付け', () => {
  it('そのユーザーの一時領域・保存領域の画像とキャッシュのキーを消す（何度実行しても同じ）', async () => {
    const { cleanup, storage, lines, deletedKeysOf } = setup();
    const jpeg = new Uint8Array([1]);
    for (const key of ['uploads/7/a.jpg', 'items/7/b.jpg', 'items/70/c.jpg', 'items/8/d.jpg']) {
      await storage.write(key, jpeg, 'image/jpeg');
    }
    expect(await cleanup(message, 1)).toEqual({ action: 'done' });
    expect([...storage.objects.keys()].sort()).toEqual(['items/70/c.jpg', 'items/8/d.jpg']);
    expect(deletedKeysOf).toEqual([7]);
    expect(lines.find((line) => line.message === 'account_cleaned_up')).toMatchObject({
      deleted_images: 2,
      deleted_keys: 3,
    });
    expect(await cleanup(message, 2)).toEqual({ action: 'done' });
  });

  it('ユーザーがまだいれば消さずに待ち、上限に達したらデッドレターキューに移す', async () => {
    const { cleanup, storage, lines } = setup({ exists: true });
    await storage.write('items/7/b.jpg', new Uint8Array([1]), 'image/jpeg');
    expect(await cleanup(message, 1)).toEqual({ action: 'retry', delaySeconds: 30 });
    expect(await cleanup(message, 3)).toEqual({ action: 'retry', delaySeconds: 0 });
    expect(storage.objects.has('items/7/b.jpg')).toBe(true);
    expect(lines.find((line) => line.message === 'account_cleanup_user_exists')).toMatchObject({ level: 'error' });
  });

  it('失敗したら再試行し、上限に達したらエラーのログを残す', async () => {
    const { cleanup, lines } = setup({ failStorage: true });
    expect(await cleanup(message, 1)).toEqual({ action: 'retry', delaySeconds: 30 });
    expect(await cleanup(message, 3)).toEqual({ action: 'retry', delaySeconds: 0 });
    expect(lines.map((line) => line.message)).toEqual(['account_cleanup_retry', 'account_cleanup_failed']);
  });
});
