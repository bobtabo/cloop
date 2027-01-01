/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { useState } from 'react';

import { MOCK_ANNOUNCEMENTS } from '../lib/mock-contents';
import type { AnnouncementFilter, AnnouncementRow } from '../types/content';

/** お知らせの一覧の状態と操作。 */
export type AnnouncementsState = {
  /** 絞り込んだお知らせ */
  announcements: AnnouncementRow[];
  /** 公開の状態ごとの件数 */
  counts: Record<AnnouncementFilter, number>;
  /** 公開の状態の絞り込み */
  filter: AnnouncementFilter;
  /** 編集しているお知らせ（新しく作るときは new、編集していなければ null） */
  editing: AnnouncementRow | 'new' | null;
  /** 操作したときの文言 */
  notice: string | null;
  /** 公開の状態の絞り込みを変えます。 */
  setFilter: (filter: AnnouncementFilter) => void;
  /** 編集の画面を開きます。 */
  edit: (target: AnnouncementRow | 'new') => void;
  /** 編集の画面を閉じます。 */
  close: () => void;
  /** 保存します（モックのため、文言だけを出す）。 */
  save: (publish: boolean) => void;
};

/**
 * お知らせの一覧と編集の画面の状態を、仮のデータで持ちます（モック）。
 *
 * @returns お知らせの一覧の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useAnnouncements(): AnnouncementsState {
  const [filter, setFilter] = useState<AnnouncementFilter>('all');
  const [editing, setEditing] = useState<AnnouncementRow | 'new' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const countOf = (status: AnnouncementFilter) =>
    MOCK_ANNOUNCEMENTS.filter((row) => status === 'all' || row.status === status).length;
  return {
    announcements: MOCK_ANNOUNCEMENTS.filter((row) => filter === 'all' || row.status === filter),
    counts: {
      all: countOf('all'),
      draft: countOf('draft'),
      scheduled: countOf('scheduled'),
      published: countOf('published'),
      ended: countOf('ended'),
    },
    filter,
    editing,
    notice,
    setFilter,
    edit: (target) => {
      setEditing(target);
      setNotice(null);
    },
    close: () => setEditing(null),
    save: (publish) => {
      setEditing(null);
      setNotice(publish ? 'お知らせを公開しました（モック）。' : '下書きを保存しました（モック）。');
    },
  };
}
