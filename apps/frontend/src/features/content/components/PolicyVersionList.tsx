/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { StatusBadge } from '@/shared/components';
import { cx } from '@/shared/lib/cx';

import { POLICY_STATUS } from '../lib/content-status';
import type { PolicyVersion } from '../types/content';

type PolicyVersionListProps = {
  /** 版（新しい順） */
  versions: readonly PolicyVersion[];
  /** 選んでいる版 */
  selected: number;
  /** 版を選んだときの処理 */
  onSelect: (version: number) => void;
};

/**
 * 規約の版の一覧のコンポーネントです。
 *
 * @param props - 版・選んでいる版・選んだときの処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function PolicyVersionList({ versions, selected, onSelect }: PolicyVersionListProps) {
  return (
    <ul className="flex flex-col gap-3">
      {versions.map((v) => {
        const status = POLICY_STATUS[v.status];
        return (
          <li key={v.version}>
            <button
              type="button"
              aria-current={v.version === selected ? 'true' : undefined}
              onClick={() => onSelect(v.version)}
              className={cx(
                'w-full rounded-xl border bg-surface px-5 py-4 text-left transition-colors hover:border-primary/40',
                v.version === selected ? 'border-primary shadow-soft' : 'border-border',
              )}
            >
              <span className="flex items-center justify-between">
                <span className="text-lg font-bold">第 {v.version} 版</span>
                <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
              </span>
              <span className="mt-2 block text-base">{v.summary || '（変更の概要は未入力）'}</span>
              <span className="mt-1 block text-sm text-text-muted">
                {v.effectiveAt ? `施行日 ${v.effectiveAt}` : `更新 ${v.updatedAt}・${v.updatedBy}`}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
