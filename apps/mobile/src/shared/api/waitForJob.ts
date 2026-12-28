/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type ApiClient, apiErrorOf, describeApiError, type ErrorDescription } from '@cloop/api';

/** ジョブの状態を問い合わせる間隔（ミリ秒）。 */
export const POLL_INTERVAL_MS = 2000;

/**
 * ジョブの完了を待つ上限（ミリ秒）。
 * この時間がたっても完了しなければ、失敗として再実行できるようにします。
 */
export const POLL_TIMEOUT_MS = 3 * 60 * 1000;

/**
 * ジョブの完了を待った結果。
 * cancelled は、待っているあいだに画面を離れたこと。
 */
export type JobOutcome =
  | { ok: true; result: unknown }
  | { ok: false; cancelled: false; error: ErrorDescription }
  | { ok: false; cancelled: true };

const TIMEOUT_MESSAGE = '処理に時間がかかっています。もう一度お試しください。';

/**
 * 指定した時間だけ待ちます。
 *
 * @param ms - 待つ時間（ミリ秒）
 * @returns 待ち終わる Promise
 */
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * ジョブ（画像解析・提案・再提案）が完了するまで、状態を問い合わせます（#13、進み具合の % は出さない）。
 * 一時的な失敗（通信・5xx）では問い合わせを続け、`POLL_TIMEOUT_MS` のあいだ問い合わせても完了しなければ失敗にします。
 *
 * @param api - API のクライアント
 * @param jobId - ジョブの ID
 * @param active - 画面を開いたままか（離れたら問い合わせをやめる）
 * @param failedMessage - ジョブが失敗したときに出す文言
 * @param intervalMs - 問い合わせる間隔（ミリ秒）
 * @returns 完了したときの結果、または失敗
 */
export async function waitForJob(
  api: ApiClient,
  jobId: string,
  active: () => boolean,
  failedMessage: string,
  intervalMs: number = POLL_INTERVAL_MS,
): Promise<JobOutcome> {
  const deadline = Date.now() + POLL_TIMEOUT_MS;
  while (Date.now() < deadline) {
    await sleep(intervalMs);
    if (!active()) return { ok: false, cancelled: true };
    let job;
    // 応答が返らないまま待ち続けないよう、上限の時刻で問い合わせを打ち切る
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), Math.max(0, deadline - Date.now()));
    try {
      job = await api.GET('/jobs/{job_id}', { params: { path: { job_id: jobId } }, signal: abort.signal });
    } catch {
      // 一時的に通信できなくても、問い合わせを続ける（打ち切ったときは、上限の確認で抜ける）
      continue;
    } finally {
      clearTimeout(timer);
    }
    if (!active()) return { ok: false, cancelled: true };
    if (!job.data) {
      const error = apiErrorOf(job);
      // 5xx は一時的なものとして問い合わせを続ける
      if (error.status >= 500) continue;
      return { ok: false, cancelled: false, error: describeApiError(error) };
    }
    if (job.data.status === 'failed') {
      return { ok: false, cancelled: false, error: { message: failedMessage, action: 'retry' } };
    }
    if (job.data.status === 'completed') return { ok: true, result: job.data.result };
  }
  return { ok: false, cancelled: false, error: { message: TIMEOUT_MESSAGE, action: 'retry' } };
}
