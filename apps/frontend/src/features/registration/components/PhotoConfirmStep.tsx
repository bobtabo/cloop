/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Button, IconButton } from '@/shared/components';

import { MAX_IMAGES } from '../hooks/useRegistration';
import type { SelectedImage } from '../types';
import { ImagePickerButton } from './ImagePickerButton';

type PhotoConfirmStepProps = {
  images: readonly SelectedImage[];
  notice: string | null;
  onAdd: (files: File[]) => void;
  onRemove: (id: string) => void;
  onAnalyze: () => void;
};

/**
 * 選んだ画像の確認のコンポーネントです。
 * 画像を外したり足したりしてから、解析を始めます（#41）。
 *
 * @param props - 選んだ画像・案内・足す・外す・解析する処理
 * @returns 描画する要素
 */
export function PhotoConfirmStep({ images, notice, onAdd, onRemove, onAnalyze }: PhotoConfirmStepProps) {
  return (
    <>
      <p className="mb-3 text-md">{images.length} 枚の画像を AI が解析し、写っている服を見つけます。</p>
      {notice && (
        <p role="alert" className="mb-3 text-sm font-bold text-danger">
          {notice}
        </p>
      )}
      <ul aria-label="選んだ画像" className="mb-3 grid grid-cols-3 gap-2">
        {images.map((image, index) => (
          <li key={image.id} className="relative">
            <img
              src={image.previewUrl}
              alt={`選んだ画像（${index + 1} 枚目）`}
              className="aspect-square w-full rounded-md bg-photo-background object-cover"
            />
            <span className="absolute top-1 right-1 rounded-full bg-surface-bright">
              <IconButton icon="close" label={`${index + 1} 枚目の画像を外す`} onClick={() => onRemove(image.id)} />
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2.5">
        {images.length < MAX_IMAGES && <ImagePickerButton label="画像を追加" onSelect={onAdd} />}
        <Button label="解析する" icon="sparkle" variant="primary" size="lg" submit onClick={onAnalyze} />
      </div>
    </>
  );
}
