/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Icon, Panel } from '@/shared/components';

import { MAX_IMAGES } from '../hooks/useRegistration';
import { ImagePickerButton } from './ImagePickerButton';

type MethodStepProps = {
  notice: string | null;
  onSelect: (files: File[]) => void;
};

/**
 * 登録方法の選択のコンポーネントです。
 * 撮り方の案内と、画像の選択を出します（#41）。
 *
 * @param props - 案内（選び直しの理由など）・選んだときの処理
 * @returns 描画する要素
 */
export function MethodStep({ notice, onSelect }: MethodStepProps) {
  return (
    <>
      {notice && (
        <p
          role="alert"
          className="mb-3 rounded-md border border-danger bg-surface-bright px-3 py-2 text-sm font-bold text-danger"
        >
          {notice}
        </p>
      )}
      <Panel title="撮り方のコツ" icon="camera">
        <ul className="flex flex-col gap-1.5 pb-2 text-md">
          <li className="flex gap-2">
            <Icon name="check" size={20} />
            服だけが写った写真がおすすめです。
          </li>
          <li className="flex gap-2">
            <Icon name="check" size={20} />
            複数の服が写っていても、AI がそれぞれ見分けます。
          </li>
          <li className="flex gap-2">
            <Icon name="check" size={20} />
            画像は一度に {MAX_IMAGES} 枚まで選べます。
          </li>
        </ul>
      </Panel>
      <ImagePickerButton label="画像を選択" variant="primary" onSelect={onSelect} />
    </>
  );
}
