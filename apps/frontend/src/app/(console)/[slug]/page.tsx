/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { findPage, MENU_GROUPS, SectionScreen } from '@/features/console';

type SectionPageProps = {
  /** パスの値（画面のパス） */
  params: Promise<{ slug: string }>;
};

// メニューにある画面だけを作る（静的エクスポートのため）
export const dynamicParams = false;

/**
 * 静的エクスポートで作る、子のメニューの画面のパスを返します。
 *
 * @returns 画面のパスの一覧
 * @author satoshi.nagashiba@gmail.com
 */
export function generateStaticParams(): { slug: string }[] {
  return MENU_GROUPS.flatMap((group) => group.children.map((child) => ({ slug: child.slug })));
}

/**
 * 子のメニューの画面の題名・説明を返します。
 *
 * @param props - パスの値
 * @returns 画面の題名・説明
 * @author satoshi.nagashiba@gmail.com
 */
export async function generateMetadata({ params }: SectionPageProps): Promise<Metadata> {
  const page = findPage((await params).slug);
  if (!page) return { title: 'cloop Admin Console' };
  return {
    title: `${page.title} | cloop Admin Console`,
    description: `cloop の管理サイトの${page.title}の画面です。`,
  };
}

/**
 * 子のメニューの画面のページです。
 *
 * @param props - パスの値
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export default async function SectionPage({ params }: SectionPageProps) {
  const page = findPage((await params).slug);
  if (!page) notFound();
  return <SectionScreen page={page} />;
}
