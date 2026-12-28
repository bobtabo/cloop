/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type ApiError, apiErrorOf, describeApiError, networkError } from '@cloop/api';

import { Lifestyle, type Provider, Region } from '@cloop/shared';

import { router, useLocalSearchParams } from 'expo-router';

import { useCallback, useState } from 'react';

import type { CategoryFilter } from '@/features/closet';
import { useAuth } from '@/features/auth';
import { mockWardrobeThumbnails } from '@/mocks/data';
import { useMockStore } from '@/mocks/MockStore';
import { useToast } from '@/shared/components';

import { lifestyles, regions, type MyPageData, type ProviderLink, type SettingsInput } from '../types';
import { useAccountActions } from './useAccountActions';
import { useMyPageLoad } from './useMyPageLoad';

type SelectableSetting = 'region' | 'lifestyle';

/** マイページのダイアログ。 */
export type MyPageDialog =
  | { type: 'none' }
  | { type: 'unlink'; provider: Provider }
  | { type: 'setting'; setting: SelectableSetting }
  | { type: 'logout' }
  | { type: 'withdraw' }
  | { type: 'reauthenticate' };

/** 読み込みの状態。 */
export type MyPageLoad =
  { type: 'loading' } | { type: 'error'; error: ApiError } | { type: 'loaded'; data: MyPageData };

/** 進んでいる操作（ボタンを押せなくするため）。 */
export type MyPageBusy = 'settings' | 'link' | 'unlink' | 'logout' | 'withdraw' | null;

type SettingOption = { title: string; options: readonly string[]; labelOf: (value: string) => string };

const settingOptions: Record<SelectableSetting, SettingOption> = {
  region: { title: '活動地域', options: regions, labelOf: (value) => (Region.is(value) ? Region.label(value) : value) },
  lifestyle: {
    title: 'ライフスタイル',
    options: lifestyles,
    /**
     * ライフスタイルの表示名を返します（区分値でなければ、そのまま返します）。
     *
     * @param value - ライフスタイル
     * @returns 表示名
     */
    labelOf: (value) => (Lifestyle.is(value) ? Lifestyle.label(value) : value),
  },
};

const wardrobeCategories = ['tops', 'bottoms', 'outer'] as const;

export { WITHDRAWN_MESSAGE } from './useAccountActions';

/**
 * マイページの画面のロジックです。
 * 利用設定・ログイン方法（プロバイダーの追加・解除）・ログアウト・退会（再認証）を扱います。
 *
 * @returns 画面の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useMyPage() {
  const { api, signOut } = useAuth();
  const store = useMockStore();
  const { showToast } = useToast();
  const { setup } = useLocalSearchParams<{ setup?: string }>();
  const { load, reload } = useMyPageLoad(api);
  const [dialog, setDialog] = useState<MyPageDialog>({ type: 'none' });
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [busy, setBusy] = useState<MyPageBusy>(null);

  /** ダイアログを閉じ、ダイアログのエラーを消します。 */
  const closeDialog = useCallback(() => {
    setDialog({ type: 'none' });
    setDialogError(null);
  }, []);
  /**
   * ダイアログを開きます（前のエラーは消します）。
   *
   * @param next - 開くダイアログ
   */
  const open = (next: MyPageDialog) => {
    setDialogError(null);
    setDialog(next);
  };

  const data = load.type === 'loaded' ? load.data : null;

  /**
   * 利用設定を保存します。
   * 活動地域が未設定なら、先に選んでもらいます（保存には活動地域が要るため）。
   *
   * @param patch - 変える利用設定
   */
  const saveSettings = async (patch: Partial<SettingsInput>) => {
    if (!data || busy) return;
    const next = { ...data.settings, ...patch };
    if (!next.region) {
      showToast('先に活動地域を設定してください');
      open({ type: 'setting', setting: 'region' });
      return;
    }
    setBusy('settings');
    try {
      const response = await api.PUT('/settings/update', {
        body: {
          region: next.region,
          temperature_tendency: next.temperature_tendency,
          lifestyle: next.lifestyle,
          version: data.settings.version,
        },
      });
      if (!response.data) {
        const error = apiErrorOf(response);
        showToast(describeApiError(error).message);
        // ほかの端末で変わっていたら、最新の内容を出し直す
        if (error.status === 409) await reload();
        return;
      }
      closeDialog();
      showToast('利用設定を保存しました');
      await reload();
      if (setup === '1' && patch.region) router.replace('/home');
    } catch {
      showToast(describeApiError(networkError()).message);
    } finally {
      setBusy(null);
    }
  };

  const account = useAccountActions({ api, signOut }, { busy, setBusy, setDialogError, closeDialog, reload });

  // アイテムの数は、クローゼットを API につなぐまで仮のデータで出す
  const wardrobe = wardrobeCategories.map((category) => ({
    category,
    image: mockWardrobeThumbnails[category],
    count: store.items.filter((item) => item.category === category).length,
  }));

  return {
    load,
    reload: () => void reload(),
    setup: setup === '1',
    /** 利用設定の案内を飛ばし、ホームへ進みます。 */
    skipSetup: () => router.replace('/home'),
    busy,
    dialog,
    dialogError,
    closeDialog,
    wardrobe,
    /**
     * カテゴリーで絞ったクローゼットを開きます。
     *
     * @param category - カテゴリー
     */
    openWardrobe: (category: CategoryFilter) => router.navigate({ pathname: '/closet', params: { category } }),

    settingOptions,
    /**
     * 利用設定を選ぶダイアログを開きます。
     *
     * @param setting - 利用設定の項目
     */
    openSetting: (setting: SelectableSetting) => open({ type: 'setting', setting }),
    saveSettings: (patch: Partial<SettingsInput>) => void saveSettings(patch),

    /**
     * 連携していれば解除の確認を開き、連携していなければ連携します。
     *
     * @param providerLink - プロバイダーと連携の状態
     */
    selectProvider: (providerLink: ProviderLink) => {
      if (providerLink.linked) open({ type: 'unlink', provider: providerLink.provider });
      else void account.link(providerLink.provider);
    },
    unlink: (provider: Provider) => void account.unlink(provider),

    /** ログアウトの確認を開きます。 */
    confirmLogout: () => open({ type: 'logout' }),
    logout: () => void account.logout(),
    /** 退会の確認を開きます。 */
    confirmWithdraw: () => open({ type: 'withdraw' }),
    /** 退会の前に、もう一度ログインするプロバイダーを選ぶダイアログを開きます。 */
    reauthenticate: () => open({ type: 'reauthenticate' }),
    withdraw: (provider: Provider) => void account.withdraw(provider),
  };
}

/** マイページの画面のロジックの戻り値。 */
export type MyPageState = ReturnType<typeof useMyPage>;
