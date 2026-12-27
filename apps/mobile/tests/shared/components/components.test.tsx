/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { fireEvent, render, screen } from '@testing-library/react-native';

import { useOnline } from '@/shared/hooks/useOnline';

import { Dialog } from '../../../src/shared/components/Dialog';
import { EmptyState } from '../../../src/shared/components/EmptyState';
import { ErrorState } from '../../../src/shared/components/ErrorState';
import { OfflineBanner } from '../../../src/shared/components/OfflineBanner';
import { PillButton } from '../../../src/shared/components/PillButton';

jest.mock('@/shared/hooks/useOnline', () => ({ useOnline: jest.fn(() => true) }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const setOnline = (online: boolean) => jest.mocked(useOnline).mockReturnValue(online);

beforeEach(() => setOnline(true));

describe('PillButton', () => {
  it('押すと onPress を呼ぶ', async () => {
    const onPress = jest.fn();
    await render(<PillButton label="保存" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: '保存' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('送信中は押せず、読み上げにも伝える', async () => {
    const onPress = jest.fn();
    await render(<PillButton label="保存" onPress={onPress} busy />);
    const button = screen.getByRole('button', { name: '保存' });
    expect(button).toBeDisabled();
    expect(button).toBeBusy();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('送信のボタンは、オフラインのあいだ押せない', async () => {
    setOnline(false);
    await render(
      <>
        <PillButton label="保存" onPress={() => undefined} submit />
        <PillButton label="閉じる" onPress={() => undefined} />
      </>,
    );
    expect(screen.getByRole('button', { name: '保存' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '閉じる' })).toBeEnabled();
  });
});

describe('EmptyState', () => {
  it('何も無いことと次にすることを、まとめて読み上げる', async () => {
    await render(
      <EmptyState
        icon="closet"
        title="アイテムはまだありません"
        message={'右上の＋から、\n登録できます。'}
        action={<PillButton label="アイテムを登録" onPress={() => undefined} />}
      />,
    );
    expect(screen.getByLabelText('アイテムはまだありません。右上の＋から、登録できます。')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'アイテムを登録' })).toBeOnTheScreen();
  });
});

describe('ErrorState', () => {
  it('エラーを出し、再試行の操作を呼ぶ', async () => {
    const onRetry = jest.fn();
    await render(<ErrorState message="通信できませんでした。" onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('通信できませんでした。');
    await fireEvent.press(screen.getByRole('button', { name: '再試行' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('再試行の操作は省ける', async () => {
    await render(<ErrorState message="見つかりませんでした" />);
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  });
});

describe('OfflineBanner', () => {
  it('オフラインのあいだだけ出す', async () => {
    setOnline(false);
    const view = await render(<OfflineBanner />);
    expect(screen.getByRole('alert')).toHaveTextContent(/オフラインです/);
    setOnline(true);
    await view.rerender(<OfflineBanner />);
    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
  });
});

describe('Dialog', () => {
  it('サーバーに送る操作だけ、オフラインのあいだ押せない', async () => {
    setOnline(false);
    await render(
      <>
        <Dialog
          visible
          title="絞り込み"
          onClose={() => undefined}
          submit={{ label: '条件をクリア', onPress: () => undefined }}
        >
          {null}
        </Dialog>
        <Dialog
          visible
          title="アイテムを編集"
          onClose={() => undefined}
          submit={{ label: '保存する', onPress: () => undefined, network: true }}
        >
          {null}
        </Dialog>
      </>,
    );
    expect(screen.getByRole('button', { name: '条件をクリア' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '保存する' })).toBeDisabled();
  });
});
