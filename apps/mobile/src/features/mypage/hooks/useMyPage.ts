/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type ApiError, apiErrorOf, describeApiError, errorMessages, networkError } from '@cloop/api';
import { Lifestyle, Provider, Region } from '@cloop/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { CategoryFilter } from '@/features/closet';
import { authorize, useAuth, type AuthProvider } from '@/features/auth';
import { mockWardrobeThumbnails } from '@/mocks/data';
import { useMockStore } from '@/mocks/MockStore';
import { useToast } from '@/shared/components';

import { lifestyles, regions, type MyPageData, type ProviderLink, type SettingsInput } from '../types';

type SelectableSetting = 'region' | 'lifestyle';

/** マイページのダイアログ。 */
export type MyPageDialog =
  | { type: 'none' }
  | { type: 'unlink'; provider: AuthProvider }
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
    labelOf: (value) => (Lifestyle.is(value) ? Lifestyle.label(value) : value),
  },
};

const wardrobeCategories = ['tops', 'bottoms', 'outer'] as const;

/** 退会したあとに出す案内。 */
export const WITHDRAWN_MESSAGE = '退会しました。ご利用ありがとうございました。';

/**
 * マイページの画面のロジックです。
 * 利用設定・ログイン方法（プロバイダーの追加・解除）・ログアウト・退会（再認証）を扱います。
 *
 * @returns 画面の状態と操作
 */
export function useMyPage() {
  const { api, signOut } = useAuth();
  const store = useMockStore();
  const { showToast } = useToast();
  const { setup } = useLocalSearchParams<{ setup?: string }>();
  const [load, setLoad] = useState<MyPageLoad>({ type: 'loading' });
  const [dialog, setDialog] = useState<MyPageDialog>({ type: 'none' });
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [busy, setBusy] = useState<MyPageBusy>(null);
  // 読み込みが重なったら、最後に始めた読み込みの結果だけを使う
  const generation = useRef({ current: 0 });

  const reload = useCallback(async () => {
    const current = ++generation.current.current;
    let next: MyPageLoad;
    try {
      const [me, settings, providers] = await Promise.all([
        api.GET('/auth/me'),
        api.GET('/settings'),
        api.GET('/providers'),
      ]);
      if (!me.data) next = { type: 'error', error: apiErrorOf(me) };
      else if (!settings.data) next = { type: 'error', error: apiErrorOf(settings) };
      else if (!providers.data) next = { type: 'error', error: apiErrorOf(providers) };
      else next = { type: 'loaded', data: { me: me.data, settings: settings.data, providers: providers.data.data } };
    } catch {
      next = { type: 'error', error: networkError() };
    }
    if (current === generation.current.current) setLoad(next);
  }, [api]);

  useEffect(() => {
    const loads = generation.current;
    void reload();
    return () => {
      // 画面を離れたら、届いた結果を使わない
      loads.current++;
    };
  }, [reload]);

  const closeDialog = useCallback(() => {
    setDialog({ type: 'none' });
    setDialogError(null);
  }, []);
  const open = (next: MyPageDialog) => {
    setDialogError(null);
    setDialog(next);
  };

  const data = load.type === 'loaded' ? load.data : null;

  /**
   * 利用設定を保存する。
   * 活動地域が未設定なら、先に選んでもらう（保存には活動地域が要るため）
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

  /** プロバイダーを追加する（認可画面を開き、戻ってきた認可コードで連携する） */
  const link = async (provider: AuthProvider) => {
    if (busy) return;
    setBusy('link');
    try {
      const result = await authorize(provider);
      if (result.type === 'cancelled') return;
      if (result.type === 'failed') {
        showToast(errorMessages.invalid_authorization);
        return;
      }
      const response = await api.POST('/providers/store', { body: result.authorization });
      if (!response.data) {
        showToast(describeApiError(apiErrorOf(response)).message);
        return;
      }
      showToast(`${Provider.label(provider)}を連携しました`);
      await reload();
    } catch {
      showToast(describeApiError(networkError()).message);
    } finally {
      setBusy(null);
    }
  };

  const unlink = async (provider: AuthProvider) => {
    if (busy) return;
    setBusy('unlink');
    try {
      const response = await api.DELETE('/providers/{provider}/delete', { params: { path: { provider } } });
      if (!response.data) {
        setDialogError(describeApiError(apiErrorOf(response)).message);
        return;
      }
      closeDialog();
      showToast(`${Provider.label(provider)}の連携を解除しました`);
      await reload();
    } catch {
      setDialogError(describeApiError(networkError()).message);
    } finally {
      setBusy(null);
    }
  };

  const logout = async () => {
    setBusy('logout');
    // API の失敗にかかわらず、端末のユーザー ID と JWT は消える（#28）
    await signOut();
    setBusy(null);
    closeDialog();
    router.replace('/login');
  };

  /**
   * 退会する。
   * 本人であることを、連携しているプロバイダーでもう一度ログインして確かめる
   */
  const withdraw = async (provider: AuthProvider) => {
    if (busy) return;
    setBusy('withdraw');
    setDialogError(null);
    try {
      const result = await authorize(provider);
      if (result.type === 'cancelled') return;
      if (result.type === 'failed') {
        setDialogError(errorMessages.invalid_authorization);
        return;
      }
      const response = await api.DELETE('/auth/me/delete', { body: result.authorization });
      if (!response.data) {
        setDialogError(describeApiError(apiErrorOf(response)).message);
        return;
      }
      await signOut();
      closeDialog();
      router.replace('/login');
      showToast(WITHDRAWN_MESSAGE);
    } catch {
      setDialogError(describeApiError(networkError()).message);
    } finally {
      setBusy(null);
    }
  };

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
    skipSetup: () => router.replace('/home'),
    busy,
    dialog,
    dialogError,
    closeDialog,
    wardrobe,
    openWardrobe: (category: CategoryFilter) => router.navigate({ pathname: '/closet', params: { category } }),

    settingOptions,
    openSetting: (setting: SelectableSetting) => open({ type: 'setting', setting }),
    saveSettings: (patch: Partial<SettingsInput>) => void saveSettings(patch),

    selectProvider: (providerLink: ProviderLink) => {
      if (providerLink.linked) open({ type: 'unlink', provider: providerLink.provider });
      else void link(providerLink.provider);
    },
    unlink: (provider: AuthProvider) => void unlink(provider),

    confirmLogout: () => open({ type: 'logout' }),
    logout: () => void logout(),
    confirmWithdraw: () => open({ type: 'withdraw' }),
    reauthenticate: () => open({ type: 'reauthenticate' }),
    withdraw: (provider: AuthProvider) => void withdraw(provider),
  };
}

/** マイページの画面のロジックの戻り値。 */
export type MyPageState = ReturnType<typeof useMyPage>;
