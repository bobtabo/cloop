/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Plus } from 'lucide-react';

import { hasRole, useAdminAccount } from '@/features/console';
import { MockNotice, PageHeader } from '@/shared/components';
import { BUTTON_PRIMARY } from '@/shared/lib/ui-styles';

import { usePolicyVersions } from '../hooks/usePolicyVersions';
import { POLICY_TITLE } from '../lib/content-status';
import type { PolicyKind } from '../types/content';
import { PolicyEditor } from './PolicyEditor';
import { PolicyVersionList } from './PolicyVersionList';

/**
 * 利用規約・プライバシーポリシーの版の画面のコンポーネントです。
 *
 * @param props - 規約の種類
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function PolicyScreen({ kind }: { kind: PolicyKind }) {
  const account = useAdminAccount();
  const state = usePolicyVersions(kind);
  const hasDraft = state.versions.some((v) => v.status === 'draft');
  return (
    <>
      <PageHeader
        group="コンテンツ管理"
        title={POLICY_TITLE[kind]}
        description="版ごとに本文を持ちます。公開すると、Web とスマホアプリに出す内容が新しい版に変わります。"
        actions={
          !hasDraft && (
            <button type="button" onClick={state.createDraft} className={BUTTON_PRIMARY}>
              <Plus className="size-5" aria-hidden />
              新しい版を作る
            </button>
          )
        }
      />
      <MockNotice />
      {state.notice && (
        <p role="status" className="mt-6 text-base">
          {state.notice}
        </p>
      )}
      <div className="mt-8 grid grid-cols-[320px_1fr] items-start gap-8">
        <PolicyVersionList versions={state.versions} selected={state.selected?.version ?? 0} onSelect={state.select} />
        {state.selected && (
          <PolicyEditor
            key={state.selected.version}
            version={state.selected}
            canPublish={hasRole(account, 'administrator')}
            onSave={state.saveDraft}
            onPublish={state.publish}
          />
        )}
      </div>
    </>
  );
}
