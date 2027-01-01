/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { useState } from 'react';

import { MOCK_POLICY_VERSIONS } from '../lib/mock-contents';
import type { PolicyKind } from '@cloop/shared';

import type { PolicyVersion } from '../types/content';

/** 規約の版の状態と操作。 */
export type PolicyVersionsState = {
  /** 版（新しい順） */
  versions: PolicyVersion[];
  /** 選んでいる版（版が無ければ null） */
  selected: PolicyVersion | null;
  /** 操作したときの文言 */
  notice: string | null;
  /** 版を選びます。 */
  select: (version: number) => void;
  /** 公開中の版をもとに、新しい版の下書きを作ります。 */
  createDraft: () => void;
  /** 下書きを保存します。 */
  saveDraft: () => void;
  /** 下書きを公開します（Administrator だけ）。 */
  publish: () => void;
};

/**
 * 規約の版の一覧と編集の状態を、仮のデータで持ちます。
 *
 * @param kind - 規約の種類
 * @returns 規約の版の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function usePolicyVersions(kind: PolicyKind): PolicyVersionsState {
  const [versions, setVersions] = useState<PolicyVersion[]>([...MOCK_POLICY_VERSIONS[kind]]);
  const [selectedVersion, setSelectedVersion] = useState(versions[0]?.version ?? 0);
  const [notice, setNotice] = useState<string | null>(null);
  const latestVersion = Math.max(0, ...versions.map((v) => v.version));
  return {
    versions,
    selected: versions.find((v) => v.version === selectedVersion) ?? null,
    notice,
    select: (version) => {
      setSelectedVersion(version);
      setNotice(null);
    },
    createDraft: () => {
      const draft: PolicyVersion = {
        version: latestVersion + 1,
        status: 'draft',
        effectiveAt: null,
        summary: '',
        updatedBy: 'あなた',
        updatedAt: '2027/01/01 10:00',
      };
      setVersions([draft, ...versions]);
      setSelectedVersion(draft.version);
      setNotice(`第 ${draft.version} 版の下書きを作りました。`);
    },
    saveDraft: () => setNotice('下書きを保存しました。'),
    publish: () => {
      setVersions(
        versions.map((v) =>
          v.version === selectedVersion
            ? { ...v, status: 'published', effectiveAt: '2027/01/01' }
            : v.status === 'published'
              ? { ...v, status: 'archived' }
              : v,
        ),
      );
      setNotice('公開しました。利用者には、次に開いたときに新しい版を出します。');
    },
  };
}
