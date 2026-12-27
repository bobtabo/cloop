/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AiProgress } from '../../../src/shared/components/AiProgress';
import { Button } from '../../../src/shared/components/Button';
import { ConfirmDialog, Dialog } from '../../../src/shared/components/Dialog';
import { EmptyState } from '../../../src/shared/components/EmptyState';
import { ErrorState } from '../../../src/shared/components/ErrorState';
import { IconButton } from '../../../src/shared/components/IconButton';
import { LoadingOverlay } from '../../../src/shared/components/LoadingOverlay';
import { OfflineBanner } from '../../../src/shared/components/OfflineBanner';
import { TabBar } from '../../../src/shared/components/TabBar';
import { TextField } from '../../../src/shared/components/TextField';
import { TOAST_DURATION_MS, ToastProvider, useToast } from '../../../src/shared/components/Toast';

const pathname = vi.hoisted(() => ({ current: '/home' }));
vi.mock('next/navigation', () => ({ usePathname: () => pathname.current }));

/** navigator.onLine を切り替えて、ブラウザの online・offline のイベントを出す。 */
function setOnline(online: boolean) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online);
  act(() => {
    window.dispatchEvent(new Event(online ? 'online' : 'offline'));
  });
}

afterEach(() => {
  vi.useRealTimers();
});

describe('Button', () => {
  it('押すと onClick を呼ぶ', async () => {
    const onClick = vi.fn();
    render(<Button label="保存" onClick={onClick} />);
    await userEvent.click(screen.getByRole('button', { name: '保存' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('送信中は押せず、読み上げにも伝える', () => {
    render(<Button label="保存" busy />);
    const button = screen.getByRole('button', { name: '保存' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('送信のボタンは、オフラインのあいだ押せない', () => {
    render(
      <>
        <Button label="保存" submit />
        <Button label="閉じる" />
      </>,
    );
    setOnline(false);
    expect(screen.getByRole('button', { name: '保存' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '閉じる' })).toBeEnabled();
    setOnline(true);
    expect(screen.getByRole('button', { name: '保存' })).toBeEnabled();
  });
});

describe('IconButton', () => {
  it('読み上げ用のラベルと選択中の状態を持つ', () => {
    render(<IconButton icon="heart" label="お気に入り" selected />);
    expect(screen.getByRole('button', { name: 'お気に入り' })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('Dialog', () => {
  it('開いているときだけ中身を出し、「閉じる」・Esc キー・背景で閉じる', async () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <Dialog open={false} title="編集" onClose={onClose}>
        本文
      </Dialog>,
    );
    expect(screen.queryByText('本文')).not.toBeInTheDocument();

    rerender(
      <Dialog open title="編集" onClose={onClose}>
        本文
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog', { name: '編集' });
    expect(screen.getByText('本文')).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: '閉じる' }));
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('中身のクリックでは閉じない', async () => {
    const onClose = vi.fn();
    render(
      <Dialog open title="編集" onClose={onClose}>
        本文
      </Dialog>,
    );
    await userEvent.click(screen.getByText('本文'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('確認のダイアログは、実行ボタンで onConfirm を呼ぶ', async () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open
        title="削除"
        message="削除しますか？"
        confirmLabel="削除する"
        icon="trash"
        onConfirm={onConfirm}
        onClose={() => undefined}
      />,
    );
    expect(screen.getByText('削除しますか？')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: '削除する' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('実行中は実行ボタンを押せない', () => {
    render(
      <ConfirmDialog
        open
        title="削除"
        message="削除しますか？"
        confirmLabel="削除する"
        busy
        onConfirm={() => undefined}
        onClose={() => undefined}
      />,
    );
    expect(screen.getByRole('button', { name: '削除する' })).toBeDisabled();
  });
});

describe('LoadingOverlay', () => {
  it('処理中の内容を出し、Esc キーでは閉じない', () => {
    render(<LoadingOverlay open message="商品情報を検索中…" description="楽天市場" />);
    const dialog = screen.getByRole('dialog', { name: '商品情報を検索中… 楽天市場' });
    expect(screen.getByRole('status')).toHaveTextContent('商品情報を検索中…');
    const cancel = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
  });
});

describe('AiProgress', () => {
  it('段階ごとの状態を、文字でも伝える', () => {
    render(
      <AiProgress
        title="AI画像解析中"
        steps={[
          { label: '画像を確認', status: 'done' },
          { label: 'アイテムを検出', status: 'running' },
          { label: '属性を判定', status: 'waiting' },
        ]}
      />,
    );
    expect(screen.getByRole('heading', { name: 'AI画像解析中' })).toBeVisible();
    const steps = screen.getAllByRole('listitem').map((item) => item.textContent);
    expect(steps).toEqual(['画像を確認：完了', 'アイテムを検出：処理中', '属性を判定：待機中']);
  });
});

describe('Toast', () => {
  function Show() {
    const { showToast } = useToast();
    return <button onClick={() => showToast('保存しました')}>show</button>;
  }

  it('短いあいだだけ出す', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <Show />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'show' }));
    expect(screen.getByRole('status')).toHaveTextContent('保存しました');
    act(() => {
      vi.advanceTimersByTime(TOAST_DURATION_MS);
    });
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('ToastProvider の外では使えない', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Show />)).toThrow('ToastProvider');
  });
});

describe('TextField', () => {
  it('エラーを入力欄に結び付ける', () => {
    render(<TextField label="アイテム名" required hint="40 文字まで" error="入力してください。" />);
    const input = screen.getByRole('textbox', { name: /アイテム名/ });
    expect(input).toBeRequired();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('40 文字まで 入力してください。');
  });

  it('multiline で複数行にする', async () => {
    const onChange = vi.fn();
    render(<TextField label="メモ" multiline onChange={onChange} />);
    const textarea = screen.getByRole('textbox', { name: 'メモ' });
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea).not.toHaveAttribute('aria-invalid');
    await userEvent.type(textarea, 'あ');
    expect(onChange).toHaveBeenCalled();
  });
});

describe('EmptyState・ErrorState', () => {
  it('空の表示は、次にすることへの導線を出す', () => {
    render(<EmptyState title="アイテムを登録しましょう" action={<Button label="アイテムを登録" />} />);
    expect(screen.getByRole('heading', { name: 'アイテムを登録しましょう' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'アイテムを登録' })).toBeVisible();
  });

  it('エラーの表示は、再試行の操作を出す', async () => {
    const onRetry = vi.fn();
    render(<ErrorState message="通信できませんでした。" onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('通信できませんでした。');
    await userEvent.click(screen.getByRole('button', { name: '再試行' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('再試行の操作は省ける', () => {
    render(<ErrorState message="見つかりませんでした" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('OfflineBanner', () => {
  it('通信が切れたら出し、つながったら消す', () => {
    render(<OfflineBanner />);
    expect(screen.queryByText(/オフラインです/)).not.toBeInTheDocument();
    setOnline(false);
    expect(screen.getByText(/オフラインです/)).toBeVisible();
    setOnline(true);
    expect(screen.queryByText(/オフラインです/)).not.toBeInTheDocument();
  });
});

describe('TabBar', () => {
  it('今いるタブ（下の階層を含む）を aria-current で示す', () => {
    pathname.current = '/closet/12';
    render(<TabBar />);
    const nav = screen.getByRole('navigation', { name: 'メインメニュー' });
    expect(nav).toBeVisible();
    expect(screen.getByRole('link', { name: 'クローゼット' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'ホーム' })).not.toHaveAttribute('aria-current');
    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/home',
      '/closet',
      '/history',
      '/mypage',
    ]);
  });
});
