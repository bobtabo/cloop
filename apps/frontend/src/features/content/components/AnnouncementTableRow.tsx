/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { StatusBadge } from '@/shared/components';
import { TD, TR } from '@/shared/lib/ui-styles';

import { ANNOUNCEMENT_STATUS } from '../lib/content-status';
import type { AnnouncementRow } from '../types/content';

type AnnouncementTableRowProps = {
  /** お知らせ */
  announcement: AnnouncementRow;
  /** 編集するときの処理 */
  onEdit: () => void;
};

/**
 * お知らせの一覧の 1 行のコンポーネントです。
 *
 * @param props - お知らせ・編集するときの処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function AnnouncementTableRow({ announcement, onEdit }: AnnouncementTableRowProps) {
  const status = ANNOUNCEMENT_STATUS[announcement.status];
  const period = announcement.publishAt ? `${announcement.publishAt} 〜 ${announcement.endAt ?? ''}` : '—';
  return (
    <tr className={TR}>
      <td className={TD}>
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </td>
      <td className={TD}>
        <button type="button" onClick={onEdit} className="text-left font-bold hover:underline">
          {announcement.title}
        </button>
      </td>
      <td className={`${TD} text-base whitespace-nowrap`}>{period}</td>
      <td className={`${TD} text-base whitespace-nowrap text-text-muted`}>第 {announcement.version} 版</td>
      <td className={`${TD} text-base whitespace-nowrap text-text-muted`}>
        {announcement.updatedAt}
        <br />
        {announcement.updatedBy}
      </td>
    </tr>
  );
}
