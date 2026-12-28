/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { useId } from 'react';

import { Icon } from '@/shared/components';
import { cx } from '@/shared/lib/cx';

type ImagePickerButtonProps = {
  label: string;
  variant?: 'primary' | 'default';
  disabled?: boolean;
  onSelect: (files: File[]) => void;
};

/**
 * 画像を選ぶボタンのコンポーネントです（#41、Web アプリは「画像を選択」だけで、スマートフォンのブラウザでは OS の選択画面からカメラも使えます）。
 *
 * @param props - 文言・見た目・押せないか・選んだときの処理
 * @returns 描画する要素
 */
export function ImagePickerButton({ label, variant = 'default', disabled, onSelect }: ImagePickerButtonProps) {
  const id = useId();
  return (
    <>
      <input
        id={id}
        type="file"
        accept="image/*"
        multiple
        disabled={disabled}
        className="peer sr-only"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          // 同じ画像を続けて選んでも、選んだことが伝わるように空にする
          event.target.value = '';
          if (files.length > 0) onSelect(files);
        }}
      />
      <label
        htmlFor={id}
        className={cx(
          'flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-3 text-xl font-extrabold shadow-card',
          'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
          variant === 'primary'
            ? 'border-primary-gradient-end bg-linear-to-b from-primary-gradient-start to-primary-gradient-end text-text-on-primary'
            : 'border-border-control bg-surface-bright text-text',
        )}
      >
        <Icon name="camera" size={22} />
        {label}
      </label>
    </>
  );
}
