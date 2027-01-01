/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { BUTTON_PRIMARY, BUTTON_SECONDARY, INPUT, LABEL } from '@/shared/lib/ui-styles';

import type { PolicyVersion } from '../types/content';
import { MOCK_POLICY_BODY } from '../lib/mock-contents';
import { RichTextEditor } from './RichTextEditor';

type PolicyEditorProps = {
  /** 表示・編集する版 */
  version: PolicyVersion;
  /** 公開できるか（Administrator だけ） */
  canPublish: boolean;
  /** 下書きを保存するときの処理 */
  onSave: () => void;
  /** 公開するときの処理 */
  onPublish: () => void;
};

/**
 * 規約の 1 つの版を表示・編集するコンポーネントです。
 * 下書きだけを編集でき、公開中・過去の版は表示だけにします。
 *
 * @param props - 版・公開できるか・保存・公開の処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function PolicyEditor({ version, canPublish, onSave, onPublish }: PolicyEditorProps) {
  const editable = version.status === 'draft';
  return (
    <div className="flex flex-col gap-6">
      {editable && (
        <div>
          <label className={LABEL} htmlFor="policy-summary">
            変更の概要（版の一覧に出します）
          </label>
          <input id="policy-summary" defaultValue={version.summary} className={INPUT} />
        </div>
      )}
      <RichTextEditor label={`第 ${version.version} 版の本文`} editable={editable} body={MOCK_POLICY_BODY} />
      {editable && (
        <div className="flex items-center gap-3">
          <button type="button" onClick={onPublish} disabled={!canPublish} className={BUTTON_PRIMARY}>
            公開する
          </button>
          <button type="button" onClick={onSave} className={BUTTON_SECONDARY}>
            下書きを保存
          </button>
          {!canPublish && <p className="text-sm text-text-muted">公開は管理者（Administrator）だけができます。</p>}
        </div>
      )}
    </div>
  );
}
