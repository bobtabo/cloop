/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react';

import { cx } from '../lib/cx';

type CommonProps = {
  label: string;
  /** 入力欄の下に出す補足 */
  hint?: string;
  /**
   * 形式の検証のエラー。
   * 入力欄の下に出す（#41）
   */
  error?: string;
  /** 必須の項目の印を付ける */
  required?: boolean;
};

type InputProps = CommonProps & { multiline?: false } & Omit<InputHTMLAttributes<HTMLInputElement>, 'required'>;
type TextareaProps = CommonProps & { multiline: true } & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'required'>;

const fieldClass =
  'w-full rounded-md border bg-input-background px-3 text-lg text-text placeholder:text-text-muted disabled:bg-surface-muted';

/**
 * ラベル・補足・エラー付きの入力欄のコンポーネントです。
 * multiline で複数行（メモ）にします。
 *
 * @param props - ラベル・補足・エラー・複数行か と、input・textarea の属性
 * @returns 描画する要素
 */
export function TextField(props: InputProps | TextareaProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const { label, hint, error, required, className, ...rest } = props;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined;
  const common = {
    id,
    required,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
  };
  const border = error ? 'border-danger' : 'border-border-control';

  return (
    <div className={cx('flex flex-col gap-1', className)}>
      <label htmlFor={id} className="text-sm font-bold">
        {label}
        {required && (
          <span className="ml-1 text-danger" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {rest.multiline ? (
        <textarea
          {...omitMultiline(rest)}
          {...common}
          className={cx(fieldClass, border, 'min-h-24 py-2.5 leading-relaxed')}
        />
      ) : (
        <input {...omitMultiline(rest)} {...common} className={cx(fieldClass, border, 'min-h-11 py-2')} />
      )}
      {hint && (
        <p id={hintId} className="text-xs text-text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-xs font-bold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * 属性から multiline を除きます（input・textarea に渡さないためです）。
 *
 * @param props - 入力欄の属性
 * @returns multiline を除いた属性
 */
function omitMultiline<T extends { multiline?: boolean }>({ multiline: _multiline, ...rest }: T) {
  return rest;
}
