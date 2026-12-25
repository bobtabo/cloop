import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { useSyncExternalStore } from 'react';

/** 通信できない状態か。つながっていない、またはインターネットに届かないと分かったときだけ true にする（不明は通信できるとみなす）。 */
export const isOffline = (state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>) =>
  state.isConnected === false || state.isInternetReachable === false;

let online = true;

const subscribe = (onChange: () => void) =>
  NetInfo.addEventListener((state) => {
    online = !isOffline(state);
    onChange();
  });

/** 通信できる状態かどうか（#41）。切れたら false、つながったら true に戻る。 */
export function useOnline(): boolean {
  return useSyncExternalStore(subscribe, () => online);
}
