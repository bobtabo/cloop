/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { MaintenanceStatus } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';

/** メンテナンスの列（maintenances）。 */
export type MaintenanceFields = {
  /** 未登録は null。 */
  id: number | null;
  startAt: Date;
  /** 解除するまで続けるときは null。 */
  endAt: Date | null;
  /** 管理サイトで解除した日時。 */
  endedAt: Date | null;
  cancelledAt: Date | null;
  message: string;
  createdStaffId: number;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * メンテナンス（maintenances の 1 行）のエンティティクラスです。
 * 状態は列に持たず、今の時刻と日時の列から決めます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class Maintenance {
  id!: number | null;
  startAt!: Date;
  endAt!: Date | null;
  endedAt!: Date | null;
  cancelledAt!: Date | null;
  message!: string;
  createdStaffId!: number;
  createdAt!: Date;
  updatedAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 列の値
   */
  constructor(fields: MaintenanceFields) {
    assign(this, fields);
  }

  /**
   * 開始・予約するメンテナンスを作ります。
   *
   * @param startAt - 開始日時
   * @param endAt - 終了の予定の日時（解除するまで続けるときは null）
   * @param message - スマホアプリに出す文言
   * @param staffId - 開始・予約した管理サイトのアカウントの ID
   * @param now - 現在の日時
   * @returns メンテナンス
   */
  static schedule(startAt: Date, endAt: Date | null, message: string, staffId: number, now: Date): Maintenance {
    return new Maintenance({
      id: null,
      startAt,
      endAt,
      endedAt: null,
      cancelledAt: null,
      message,
      createdStaffId: staffId,
      createdAt: now,
      updatedAt: now,
    });
  }

  /**
   * 登録済みの ID を返します。
   *
   * @returns メンテナンスの ID
   * @throws Error 未登録のとき（呼び出しの誤り）
   */
  get requiredId(): number {
    if (this.id === null) throw new Error('未登録のメンテナンスです');
    return this.id;
  }

  /**
   * 終わった日時を返します（解除した日時、または過ぎた終了の予定の日時）。
   *
   * @param now - 現在の日時
   * @returns 終わった日時（終わっていない、または取り消したときは null）
   */
  endedAtOf(now: Date): Date | null {
    if (this.cancelledAt !== null) return null;
    if (this.endedAt !== null) return this.endedAt;
    return this.endAt !== null && this.endAt.getTime() <= now.getTime() ? this.endAt : null;
  }

  /**
   * 今の状態を返します。
   *
   * @param now - 現在の日時
   * @returns 状態（開始前・メンテナンス中・終了・取り消し）
   */
  statusAt(now: Date): MaintenanceStatus {
    if (this.cancelledAt !== null) return 'cancelled';
    if (this.endedAtOf(now) !== null) return 'finished';
    return this.startAt.getTime() <= now.getTime() ? 'running' : 'scheduled';
  }

  /**
   * 期間が重なるかを返します（終了の予定が無ければ、終わりの無い期間とみなす）。
   *
   * @param startAt - 比べる期間の開始日時
   * @param endAt - 比べる期間の終了の予定の日時
   * @returns 重なれば true
   */
  overlaps(startAt: Date, endAt: Date | null): boolean {
    const beforeOtherEnds = endAt === null || this.startAt.getTime() < endAt.getTime();
    const otherBeforeThisEnds = this.endAt === null || startAt.getTime() < this.endAt.getTime();
    return beforeOtherEnds && otherBeforeThisEnds;
  }

  /**
   * メンテナンスを解除します。
   *
   * @param now - 現在の日時
   */
  finish(now: Date): void {
    this.endedAt = now;
    this.updatedAt = now;
  }

  /**
   * 予約を取り消します。
   *
   * @param now - 現在の日時
   */
  cancel(now: Date): void {
    this.cancelledAt = now;
    this.updatedAt = now;
  }
}
