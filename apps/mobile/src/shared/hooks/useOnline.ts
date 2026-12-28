/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { useSyncExternalStore } from 'react';

/**
 * 通信できない状態かを判定します。
 * つながっていない、またはインターネットに届かないと分かったときだけ true にします（不明は通信できるとみなします）。
 *
 * @param state - 通信の状態
 * @returns 通信できなければ true
 */
export const isOffline = (state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>) =>
  state.isConnected === false || state.isInternetReachable === false;

let online = true;

/**
 * 通信の状態の変化を購読します。
 *
 * @param onChange - 変化したときの処理
 * @returns 購読をやめる関数
 */
const subscribe = (onChange: () => void) =>
  NetInfo.addEventListener((state) => {
    online = !isOffline(state);
    onChange();
  });

/**
 * 通信できる状態かを返します（#41）。
 * 切れたら false、つながったら true に戻ります。
 *
 * @returns 通信できれば true
 */
export function useOnline(): boolean {
  return useSyncExternalStore(subscribe, () => online);
}
