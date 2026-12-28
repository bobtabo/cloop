/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { Button, Icon, useToast } from '@/shared/components';

import { useNewWearRecord } from '../hooks/useNewWearRecord';
import { EvaluationFields } from './EvaluationFields';
import { WearRecordFields } from './WearRecordFields';

/**
 * 着用履歴タブからの着用履歴の登録の画面のコンポーネントです。
 * 登録したら、その着用履歴の詳細を開きます（#41）。
 *
 * @returns 描画する要素
 */
export function NewWearRecordScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const flow = useNewWearRecord((id) => {
    showToast('着用履歴を登録しました');
    router.replace(`/history/record?id=${id}`);
  });
  return (
    <>
      <div className="mb-3 flex items-center gap-2">
        {flow.busy ? (
          // 登録中に離れると、登録できたかどうかが分からないまま冪等キーも失うため、戻れないようにする
          <button
            type="button"
            disabled
            aria-label="着用履歴へ戻る"
            className="flex size-11 items-center justify-center rounded-full opacity-40"
          >
            <Icon name="back" />
          </button>
        ) : (
          <Link
            href="/history"
            aria-label="着用履歴へ戻る"
            className="flex size-11 items-center justify-center rounded-full"
          >
            <Icon name="back" />
          </Link>
        )}
        <h1 className="text-title font-extrabold">着用履歴の登録</h1>
      </div>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          flow.submit();
        }}
      >
        <WearRecordFields
          form={flow.form}
          today={flow.today}
          fieldErrors={flow.fieldErrors}
          disabled={flow.busy}
          onChange={flow.setForm}
        />
        <EvaluationFields
          value={flow.evaluation}
          disabled={flow.busy}
          errors={flow.fieldErrors}
          onChange={flow.setEvaluation}
        />
        {flow.error && (
          <p role="alert" className="text-sm font-bold text-danger">
            {flow.error.message}
          </p>
        )}
        <Button type="submit" label="登録する" variant="primary" size="lg" submit busy={flow.busy} />
      </form>
    </>
  );
}
