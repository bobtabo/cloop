/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { type ApiError, describeApiError, errorMessages } from '@cloop/api';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { Button, Dialog, ErrorState, Icon, Spinner, useToast } from '@/shared/components';
import { useToday } from '@/shared/hooks/useToday';

import { useWearRecord } from '../hooks/useWearRecord';
import {
  type EvaluationForm,
  isEvaluated,
  toEvaluationForm,
  toWearForm,
  type WearForm,
  type WearRecord,
} from '../types';
import { validateWearForm } from '../types/validate';
import { DeleteWearRecordDialog } from './DeleteWearRecordDialog';
import { EvaluationFields } from './EvaluationFields';
import { EvaluationPanel } from './EvaluationPanel';
import { SaveError } from './SaveError';
import { WearInfoPanel } from './WearInfoPanel';
import { WearRecordDetailHeader } from './WearRecordDetailHeader';
import { WearRecordFields } from './WearRecordFields';
import { WornItemsPanel } from './WornItemsPanel';

/**
 * 着用履歴の詳細の画面のコンポーネントです（`/history/record?id=`）。
 * 着用情報・気象・アイテム・評価を出し、
 * 評価の登録・編集、着用情報の編集、削除を行います（#3・#41）。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function WearRecordDetailScreen() {
  const id = Number(useSearchParams().get('id'));
  if (!Number.isSafeInteger(id) || id <= 0) return <ErrorState message={errorMessages.not_found} />;
  return <Detail id={id} />;
}

/**
 * 着用履歴の詳細の中身のコンポーネントです。
 *
 * @param props - 着用履歴の ID
 * @returns 描画する要素
 */
function Detail({ id }: { id: number }) {
  const router = useRouter();
  const { showToast } = useToast();
  const detail = useWearRecord(id);
  const [dialog, setDialog] = useState<'evaluation' | 'edit' | 'delete' | null>(null);
  const [deleteError, setDeleteError] = useState<ApiError | null>(null);
  const { state } = detail;

  const header = <WearRecordDetailHeader />;
  if (state.type === 'loading') {
    return (
      <>
        {header}
        <Spinner label="着用履歴を読み込み中" />
      </>
    );
  }
  if (state.type === 'notFound' || state.type === 'error') {
    return (
      <>
        {header}
        <ErrorState
          message={state.type === 'notFound' ? errorMessages.not_found : describeApiError(state.error).message}
          onRetry={state.type === 'error' ? detail.reload : undefined}
        />
      </>
    );
  }
  const { record } = state;
  const busy = detail.busy !== null;
  return (
    <>
      {header}
      <div className="flex flex-col gap-4">
        <WearInfoPanel record={record} />
        <WornItemsPanel record={record} />
        <EvaluationPanel record={record} busy={busy} onEdit={() => setDialog('evaluation')} />
        <div className="flex flex-col gap-2">
          <Button label="着用情報を編集" icon="edit" disabled={busy} onClick={() => setDialog('edit')} />
          <Button
            label="削除"
            icon="trash"
            variant="danger"
            disabled={busy}
            onClick={() => {
              setDeleteError(null);
              setDialog('delete');
            }}
          />
        </div>
      </div>
      {dialog === 'evaluation' && (
        <EvaluationDialog
          record={record}
          busy={detail.busy === 'evaluation'}
          onSave={detail.saveEvaluation}
          onReload={detail.reload}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'edit' && (
        <EditDialog
          record={record}
          busy={detail.busy === 'update'}
          onSave={detail.update}
          onReload={detail.reload}
          onClose={() => setDialog(null)}
        />
      )}
      <DeleteWearRecordDialog
        open={dialog === 'delete'}
        busy={detail.busy === 'delete'}
        error={deleteError}
        onReload={() => {
          // ほかの操作で変わっていたら、確認を閉じて最新の内容を見てから削除し直せるようにする
          setDialog(null);
          setDeleteError(null);
          detail.reload();
        }}
        onClose={() => {
          if (detail.busy !== 'delete') setDialog(null);
        }}
        onConfirm={() =>
          void detail.remove().then((error) => {
            if (error) {
              setDeleteError(error);
              return;
            }
            showToast('着用履歴を削除しました');
            router.replace('/history');
          })
        }
      />
    </>
  );
}

type SaveDialogProps<T> = {
  record: WearRecord;
  busy: boolean;
  onSave: (value: T) => Promise<ApiError | null>;
  onReload: () => void;
  onClose: () => void;
};

/**
 * 評価を登録・編集するダイアログのコンポーネントです。
 *
 * @param props - 着用履歴・処理中か・保存する処理・読み込み直す処理・閉じる処理
 * @returns 描画する要素
 */
function EvaluationDialog({ record, busy, onSave, onReload, onClose }: SaveDialogProps<EvaluationForm>) {
  const [form, setForm] = useState<EvaluationForm>(() => toEvaluationForm(record));
  const [error, setError] = useState<ApiError | null>(null);
  return (
    <Dialog
      open
      title={isEvaluated(record) ? '評価を編集' : '評価する'}
      onClose={() => !busy && onClose()}
      submit={{
        label: '保存する',
        busy,
        /** 評価を保存し、保存できたらダイアログを閉じます。 */
        onClick: () =>
          void onSave(form).then((failure) => {
            if (failure) setError(failure);
            else onClose();
          }),
      }}
    >
      <div className="flex flex-col gap-4">
        <EvaluationFields value={form} disabled={busy} errors={error?.errors} onChange={setForm} />
      </div>
      {error && (
        <SaveError
          error={error}
          onReload={() => {
            onReload();
            onClose();
          }}
        />
      )}
    </Dialog>
  );
}

/**
 * 着用情報を編集するダイアログのコンポーネントです。
 *
 * @param props - 着用履歴・処理中か・保存する処理・読み込み直す処理・閉じる処理
 * @returns 描画する要素
 */
function EditDialog({ record, busy, onSave, onReload, onClose }: SaveDialogProps<WearForm>) {
  const today = useToday();
  const [form, setForm] = useState<WearForm>(() => toWearForm(record));
  const [fieldErrors, setFieldErrors] = useState<ApiError['errors']>([]);
  const [error, setError] = useState<ApiError | null>(null);
  // 着用日・活動地域を変えると、気象の観測値を取り直す（#32）
  const refetchesWeather = form.wornOn !== record.worn_on || form.region !== record.region;
  return (
    <Dialog
      open
      title="着用情報を編集"
      onClose={() => !busy && onClose()}
      submit={{
        label: '保存する',
        busy,
        /** 入力を確かめて着用情報を保存し、保存できたらダイアログを閉じます。 */
        onClick: () => {
          const errors = validateWearForm(form, today);
          setFieldErrors(errors);
          setError(null);
          if (errors.length > 0) return;
          void onSave(form).then((failure) => {
            if (!failure) {
              onClose();
              return;
            }
            setFieldErrors(failure.errors);
            setError(failure);
          });
        },
      }}
    >
      <WearRecordFields form={form} today={today} fieldErrors={fieldErrors} disabled={busy} onChange={setForm} />
      {refetchesWeather && (
        <p className="mt-2 flex items-center gap-1.5 text-sm">
          <Icon name="cloud" size={18} />
          着用日・活動地域を変えると、気象の観測値を取得し直します。
        </p>
      )}
      {error && (
        <SaveError
          error={error}
          onReload={() => {
            onReload();
            onClose();
          }}
        />
      )}
    </Dialog>
  );
}
