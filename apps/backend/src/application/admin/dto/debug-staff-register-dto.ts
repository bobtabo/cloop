/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * デバッグのメニューから、ダミーのアカウントで利用申請する入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DebugStaffRegisterDto {
  /** ログイン状態のアカウント（操作した Administrator）の ID。 */
  accountId = 0;
  /** ダミーのアカウントを見分ける文字列（Google の利用者 ID・メールアドレス・名前に使う）。 */
  key = '';
  /** リクエスト ID（通知のジョブに引き継ぐ）。 */
  requestId: string | undefined = undefined;
}
