/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import Link from 'next/link';

import { Icon, IconButton } from '@/shared/components';

import { type RegistrationStep, useRegistration } from '../hooks/useRegistration';
import { AnalyzingStep } from './AnalyzingStep';
import { CompleteStep } from './CompleteStep';
import { EditStep } from './EditStep';
import { MethodStep } from './MethodStep';
import { PhotoConfirmStep } from './PhotoConfirmStep';
import { SelectStep } from './SelectStep';

/** 段階ごとの見出しと、戻る先（なければ戻る操作を出さない、restart は選んだ画像を外して選び直す）。 */
const STEPS: Record<RegistrationStep, { title: string; back: RegistrationStep | 'restart' | null }> = {
  method: { title: 'アイテム登録', back: null },
  confirm: { title: '画像の確認', back: 'restart' },
  analyzing: { title: '解析中', back: null },
  select: { title: '登録するアイテムの選択', back: 'confirm' },
  edit: { title: '情報の確認・編集', back: 'select' },
  complete: { title: '登録完了', back: null },
};

/**
 * アイテム登録の画面のコンポーネントです（#41、登録方法の選択 → 画像の確認 → 解析中 → 登録対象の選択 → 情報の確認・編集 → 登録完了）。
 *
 * @returns 描画する要素
 */
export function RegistrationScreen() {
  const registration = useRegistration();
  const { step } = registration;
  const { title, back } = STEPS[step];

  return (
    <>
      <div className="mb-3 flex items-center gap-2">
        {back ? (
          <IconButton
            icon="back"
            label={back === 'restart' ? '画像を選び直す' : '前の画面へ戻る'}
            disabled={registration.registering}
            onClick={() => (back === 'restart' ? registration.restart() : registration.goTo(back))}
          />
        ) : step === 'method' ? (
          <Link
            href="/closet"
            aria-label="クローゼットへ戻る"
            className="flex size-11 items-center justify-center rounded-full"
          >
            <Icon name="back" />
          </Link>
        ) : null}
        <h1 className="text-title font-extrabold">{title}</h1>
      </div>
      {step === 'method' && <MethodStep notice={registration.notice} onSelect={registration.addImages} />}
      {step === 'confirm' && (
        <PhotoConfirmStep
          images={registration.images}
          notice={registration.notice}
          onAdd={registration.addImages}
          onRemove={registration.removeImage}
          onAnalyze={registration.analyze}
        />
      )}
      {step === 'analyzing' && (
        <AnalyzingStep
          phase={registration.phase}
          error={registration.analysisError}
          nothingDetected={registration.nothingDetected}
          onRetry={registration.analyze}
          onReselect={() => registration.restart()}
        />
      )}
      {step === 'select' && (
        <SelectStep
          detected={registration.detected}
          selected={registration.selected}
          onToggle={registration.toggleSelected}
          onNext={registration.confirmSelection}
        />
      )}
      {step === 'edit' && (
        <EditStep
          items={registration.selected.map((index) => registration.detected[index]!)}
          forms={registration.forms}
          fieldErrors={registration.fieldErrors}
          busy={registration.registering}
          error={registration.registerError}
          onChange={registration.setForm}
          onRegister={registration.register}
        />
      )}
      {step === 'complete' && (
        <CompleteStep count={registration.registeredCount} onContinue={() => registration.restart()} />
      )}
    </>
  );
}
