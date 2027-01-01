/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/** モックの、利用申請中のアカウントの件数。 */
const MOCK_PENDING_COUNT = 2;

/**
 * 利用申請中のアカウントの件数を返します（Administrator だけ）。
 * モックのため、仮の件数を返します。
 *
 * @param enabled - 件数を出すか（Administrator のときだけ true にする）
 * @returns 利用申請中の件数（出さないときは 0）
 * @author satoshi.nagashiba@gmail.com
 */
export function usePendingApprovalCount(enabled: boolean): number {
  return enabled ? MOCK_PENDING_COUNT : 0;
}
