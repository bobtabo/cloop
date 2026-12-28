/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { type ApiError, describeApiError, errorMessages } from '@cloop/api';
import { Category, Feeling, formatJapaneseDate, Region, Scene, WeatherCondition } from '@cloop/shared';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { ItemThumb } from '@/features/closet';
import { Button, ConfirmDialog, Dialog, ErrorState, Icon, Panel, Spinner, useToast } from '@/shared/components';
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
import { EvaluationFields } from './EvaluationFields';
import { WearRecordFields } from './WearRecordFields';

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

function Detail({ id }: { id: number }) {
  const router = useRouter();
  const { showToast } = useToast();
  const detail = useWearRecord(id);
  const [dialog, setDialog] = useState<'evaluation' | 'edit' | 'delete' | null>(null);
  const [deleteError, setDeleteError] = useState<ApiError | null>(null);
  const { state } = detail;

  const header = <DetailHeader />;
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
      <DeleteDialog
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

/**
 * 着用履歴の詳細の見出し（着用履歴へ戻るリンク付き）のコンポーネントです。
 *
 * @returns 描画する要素
 */
function DetailHeader() {
  return (
    <div className="mb-3 flex items-center gap-2">
      <Link
        href="/history"
        aria-label="着用履歴へ戻る"
        className="flex size-11 items-center justify-center rounded-full"
      >
        <Icon name="back" />
      </Link>
      <h1 className="text-title font-extrabold">着用履歴</h1>
    </div>
  );
}

/**
 * 着用情報と、着用日の気象のパネルのコンポーネントです。
 *
 * @param props - 着用履歴
 * @returns 描画する要素
 */
function WearInfoPanel({ record }: { record: WearRecord }) {
  return (
    <Panel title="着用情報・天気" icon="calendar">
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 pb-3 text-sm">
        <Row label="着用日" value={formatJapaneseDate(record.worn_on, { weekday: true })} />
        <Row label="活動地域" value={Region.label(record.region)} />
        <Row label="着用シーン" value={record.scene ? Scene.label(record.scene) : 'なし'} />
        <WeatherRows record={record} />
      </dl>
    </Panel>
  );
}

/**
 * 着用したアイテムのパネルのコンポーネントです。
 * クローゼットに残っているアイテムは、アイテムの詳細へ移れます。
 *
 * @param props - 着用履歴
 * @returns 描画する要素
 */
function WornItemsPanel({ record }: { record: WearRecord }) {
  return (
    <Panel title="着用アイテム" icon="shirt">
      <ul className="flex flex-col gap-1.5 pb-3">
        {record.items.map((item) => {
          const body = (
            <>
              <ItemThumb imageUrl={item.image_url} className="size-12" />
              <span className="flex flex-col">
                <span className="text-xs text-text-muted">{Category.label(item.item_category)}</span>
                <span className="font-bold">{item.item_name}</span>
                {item.is_deleted && <span className="text-xs text-text-muted">（クローゼットに無いアイテム）</span>}
              </span>
            </>
          );
          return (
            <li key={item.item_id}>
              {item.is_deleted ? (
                <span className="flex items-center gap-2">{body}</span>
              ) : (
                <Link href={`/closet/item?id=${item.item_id}`} className="flex items-center gap-2">
                  {body}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

/**
 * 評価のパネルのコンポーネントです。
 * 評価していなければ、評価を促します。
 *
 * @param props - 着用履歴・処理中か・評価を編集する処理
 * @returns 描画する要素
 */
function EvaluationPanel({ record, busy, onEdit }: { record: WearRecord; busy: boolean; onEdit: () => void }) {
  return (
    <Panel title="評価" icon="star">
      <div className="flex flex-col gap-2 pb-3">
        {isEvaluated(record) ? (
          <>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
              <Row label="体感評価" value={record.feeling ? Feeling.label(record.feeling) : '未登録'} />
              <Row label="満足度" value={record.satisfaction ? `星 ${record.satisfaction}（5 段階）` : '未登録'} />
              <Row label="メモ" value={record.memo ? record.memo : '未登録'} />
            </dl>
            <Button label="評価を編集" icon="edit" disabled={busy} onClick={onEdit} />
          </>
        ) : (
          <>
            <p className="text-sm text-text-muted">まだ評価していません。着た感想を残すと、次の提案に活かされます。</p>
            <Button label="評価する" icon="star" variant="primary" disabled={busy} onClick={onEdit} />
          </>
        )}
      </div>
    </Panel>
  );
}

type DeleteDialogProps = {
  open: boolean;
  busy: boolean;
  /** 削除の失敗 */
  error: ApiError | null;
  onReload: () => void;
  onClose: () => void;
  onConfirm: () => void;
};

/**
 * 着用履歴の削除の確認のコンポーネントです。
 *
 * @param props - 開いているか・処理中か・削除の失敗・再読み込み・閉じる・削除する処理
 * @returns 描画する要素
 */
function DeleteDialog({ open, busy, error, onReload, onClose, onConfirm }: DeleteDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      title="着用履歴を削除"
      message={
        <>
          この着用履歴と評価を削除します。元に戻せません。
          {error && <SaveError error={error} onReload={onReload} />}
        </>
      }
      confirmLabel="削除する"
      variant="danger"
      icon="trash"
      busy={busy}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-text-muted">{label}</dt>
      <dd className="whitespace-pre-wrap">{value}</dd>
    </>
  );
}

const number = (value: number | null | undefined, unit: string) =>
  value === null || value === undefined ? '—' : `${value}${unit}`;

function WeatherRows({ record }: { record: WearRecord }) {
  const weather = record.weather;
  if (!weather.observed_at) {
    return <Row label="天気" value="気象情報を取得できませんでした" />;
  }
  return (
    <>
      <Row label="天候" value={weather.weather_condition ? WeatherCondition.label(weather.weather_condition) : '—'} />
      <Row
        label="最高／最低気温"
        value={`${number(weather.high_celsius, '℃')} / ${number(weather.low_celsius, '℃')}`}
      />
      <Row label="降水量" value={number(weather.precipitation_mm, ' mm')} />
      <Row label="湿度" value={number(weather.humidity_percent, '%')} />
      <Row label="風速" value={number(weather.wind_speed_mps, ' m/s')} />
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
 * 保存に失敗したときの表示。
 * ほかの操作で内容が変わっていたら（409）、最新の内容を読み込めるようにする。
 */
function SaveError({ error, onReload }: { error: ApiError; onReload: () => void }) {
  return (
    // 削除の確認では文章（p）の中に出すため、span で包む
    <span role="alert" className="mt-2 flex flex-col gap-1.5 text-sm font-bold text-danger">
      {describeApiError(error).message}
      {error.status === 409 && <Button label="最新の内容を読み込む" icon="refresh" onClick={onReload} />}
    </span>
  );
}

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
