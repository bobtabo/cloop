/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describeApiError, type ErrorDescription, errorMessages } from '@cloop/api';
import {
  Category,
  Color,
  ExternalService,
  formatJapaneseDate,
  isDateString,
  Thickness,
  toJstDate,
} from '@cloop/shared';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Dialog,
  DialogMessage,
  Dots,
  ErrorState,
  Icon,
  IconButton,
  LoadingOverlay,
  Photo,
  PillButton,
  Screen,
  Tag,
  Toolbar,
} from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { type ItemDetailModel, safeProductUrl, useItemDetail } from '../hooks/useItemDetail';
import type { ItemDetail, ItemProduct } from '../types';
import { ItemFormDialog } from './ItemFormDialog';

/** 商品情報を検索する外部サービス（検索中の表示に使う）。 */
const PRODUCT_SERVICES = ExternalService.codes.map(ExternalService.label).join('・');

/**
 * 区分値のラベルを返します（知らない値はそのまま出します）。
 *
 * @param definition - 区分値の定義
 * @param value - 値
 * @returns 表示する文字（未設定なら空）
 */
function labelOf<Code extends string>(
  definition: { is: (value: unknown) => value is Code; label: (code: Code) => string },
  value: string | null | undefined,
): string {
  if (!value) return '';
  return definition.is(value) ? definition.label(value) : value;
}

/**
 * 日付を「2026年3月1日」の形にします。
 *
 * @param value - 日付（YYYY-MM-DD）
 * @returns 表示する文字（未設定なら空）
 */
const dateLabel = (value: string | null | undefined): string =>
  value && isDateString(value) ? formatJapaneseDate(value) : '';

/**
 * アイテムの属性の一覧を作ります。
 * 基本の項目はいつも出し、その他の項目は値があるものだけ出します。
 *
 * @param item - アイテム
 * @returns 項目名と値の組
 */
function specsOf(item: ItemDetail): [string, string][] {
  const basics: [string, string][] = [
    ['カテゴリー', labelOf(Category, item.category)],
    ['カラー', labelOf(Color, item.color)],
    ['ブランド', item.brand ?? ''],
    [
      '購入価格',
      item.purchase_price === null || item.purchase_price === undefined
        ? ''
        : `¥${item.purchase_price.toLocaleString('ja-JP')}`,
    ],
    ['購入日', dateLabel(item.purchase_date)],
  ];
  const others: [string, string][] = [
    ['柄', item.pattern ?? ''],
    ['素材', item.material ?? ''],
    ['生地の厚さ', labelOf(Thickness, item.thickness)],
    ['サイズ', item.size ?? ''],
    ['購入ショップ', item.purchase_shop ?? ''],
    ['メモ', item.memo ?? ''],
  ];
  const wear: [string, string][] = [
    ['着用回数', `${item.wear_count}回`],
    ['最後に着た日', dateLabel(item.last_worn_on)],
  ];
  return [...basics, ...others.filter(([, value]) => value !== ''), ...wear];
}

/**
 * アイテム詳細画面のコンポーネントです。
 *
 * @param props - アイテム ID（URL の値）
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function ItemDetailScreen({ id }: { id: string }) {
  const itemId = Number(id);
  if (!Number.isSafeInteger(itemId) || itemId <= 0) return <NotFound />;
  // 別のアイテムに移ったら作り直し、前のアイテムの状態で操作しないようにする
  return <ItemDetailContent key={itemId} id={itemId} />;
}

/**
 * アイテムが見つからないときの表示です。
 *
 * @returns 描画する要素
 */
function NotFound() {
  return (
    <Screen edges={['top', 'bottom']}>
      <Toolbar onBack={() => router.back()} />
      <ErrorState message={errorMessages.not_found} />
    </Screen>
  );
}

/**
 * アイテム詳細の中身のコンポーネントです。
 *
 * @param props - アイテム ID
 * @returns 描画する要素
 */
function ItemDetailContent({ id }: { id: number }) {
  const detail = useItemDetail(id);
  const { state } = detail;

  if (state.type !== 'loaded') {
    return (
      <Screen edges={['top', 'bottom']}>
        <Toolbar onBack={detail.back} />
        {state.type === 'loading' ? (
          <ActivityIndicator
            size="large"
            color={colors.primary}
            accessibilityLabel="読み込み中"
            style={styles.loading}
          />
        ) : (
          <ErrorState
            message={describeApiError(state.error).message}
            onRetry={state.error.status === 404 ? undefined : detail.reload}
          />
        )}
      </Screen>
    );
  }

  const { item } = state;
  return (
    <Screen edges={['top', 'bottom']}>
      <Toolbar
        onBack={detail.back}
        right={<IconButton icon="more" label="アイテムのメニュー" onPress={detail.openMenu} />}
      />
      <ItemPhotos item={item} index={detail.photoIndex} onSelect={detail.setPhotoIndex} />
      <View style={styles.title}>
        <AppText size="title" weight="extrabold" accessibilityRole="header" style={styles.name}>
          {item.name}
        </AppText>
        <IconButton
          icon="heart"
          label="お気に入り"
          size={32}
          selected={item.is_favorite}
          color={item.is_favorite ? colors.danger : colors.text}
          fill={item.is_favorite ? colors.favorite : undefined}
          onPress={detail.toggleFavorite}
        />
      </View>
      <View style={styles.specs}>
        {specsOf(item).map(([label, value]) => (
          <View key={label} style={styles.spec}>
            <AppText size="md" weight="bold" color={colors.textMuted} style={styles.specLabel}>
              {label}
            </AppText>
            <AppText size="md" weight="semibold" style={styles.specValue}>
              {value || '—'}
            </AppText>
          </View>
        ))}
      </View>
      {item.product && <ProductSection product={item.product} detail={detail} />}
      {detail.error && <ActionError error={detail.error} onReload={detail.reload} />}
      <View style={styles.actions}>
        <PillButton
          label="商品情報を取得"
          icon="link"
          onPress={detail.confirmProduct}
          disabled={detail.busy !== null}
          submit
          style={styles.action}
        />
        <PillButton
          label="編集"
          icon="edit"
          variant="primary"
          onPress={detail.openEdit}
          disabled={detail.busy !== null}
          style={styles.action}
        />
      </View>
      <AppText size="xs" color={colors.textMuted} align="center" style={styles.caption}>
        {`${PRODUCT_SERVICES}で商品を検索し、\nアイテム情報を商品情報で上書きします。`}
      </AppText>
      <LoadingOverlay visible={detail.busy === 'product'} message="商品情報を検索中…" description={PRODUCT_SERVICES} />
      <LoadingOverlay visible={detail.busy === 'unlink'} message="商品情報の連携を解除中…" />

      <ItemConfirmDialogs detail={detail} />
      <ItemFormDialog
        visible={detail.dialog === 'edit'}
        item={item}
        busy={detail.busy === 'save'}
        onClose={detail.closeDialog}
        onSave={detail.save}
        onReload={detail.reload}
      />
    </Screen>
  );
}

/**
 * アイテムのメニューと、削除・商品情報の取得・連携の解除の確認のコンポーネントです。
 *
 * @param props - アイテム詳細の状態と操作
 * @returns 描画する要素
 */
function ItemConfirmDialogs({ detail }: { detail: ItemDetailModel }) {
  return (
    <>
      <Dialog visible={detail.dialog === 'menu'} title="アイテムのメニュー" onClose={detail.closeDialog}>
        <PillButton label="アイテムを削除" icon="trash" variant="danger" onPress={detail.confirmRemove} />
      </Dialog>
      <Dialog
        visible={detail.dialog === 'confirmRemove'}
        title="アイテムを削除"
        onClose={detail.closeDialog}
        submit={{
          label: '削除する',
          onPress: detail.remove,
          variant: 'danger',
          network: true,
          busy: detail.busy === 'remove',
        }}
      >
        <DialogMessage>このアイテムを削除します。着用履歴からは、削除後も参照できます。</DialogMessage>
      </Dialog>
      <Dialog
        visible={detail.dialog === 'confirmProduct'}
        title="商品情報を取得"
        onClose={detail.closeDialog}
        submit={{ label: '取得して上書きする', onPress: detail.fetchProduct, network: true }}
      >
        <DialogMessage>
          見つかった商品の情報で、アイテム名・カテゴリー・カラー・ブランドなどを上書きします。画像・購入価格・購入日は変わりません。
        </DialogMessage>
      </Dialog>
      <Dialog
        visible={detail.dialog === 'confirmUnlink'}
        title="商品情報の連携の解除"
        onClose={detail.closeDialog}
        submit={{ label: '解除する', onPress: detail.unlinkProduct, variant: 'danger', network: true }}
      >
        <DialogMessage>商品情報の連携を解除します。上書きしたアイテム情報は元に戻りません。</DialogMessage>
      </Dialog>
    </>
  );
}

/**
 * アイテムの写真のコンポーネントです（複数枚なら切り替えられます）。
 *
 * @param props - アイテム・表示中の写真の番号・切り替える処理
 * @returns 描画する要素
 */
function ItemPhotos({ item, index, onSelect }: { item: ItemDetail; index: number; onSelect: (index: number) => void }) {
  const url = item.images[index]?.url;
  // 描き直しのたびに同じ画像を読み直さないよう、URL が同じなら同じ source を渡す
  const source = useMemo(() => (url ? { uri: url } : undefined), [url]);
  return (
    <>
      <Photo source={source} alt={item.name} fit="contain" style={styles.photo} />
      {item.images.length > 1 && (
        <Dots total={item.images.length} active={index} onSelect={onSelect} label="アイテム画像" />
      )}
    </>
  );
}

/**
 * 紐付けた商品情報の欄のコンポーネントです（出典の表記・商品ページ・連携の解除）。
 *
 * @param props - 商品情報・アイテム詳細の状態と操作
 * @returns 描画する要素
 */
function ProductSection({ product, detail }: { product: ItemProduct; detail: ItemDetailModel }) {
  const service = labelOf(ExternalService, product.service);
  const url = safeProductUrl(product.url);
  const rows: [string, string][] = [
    ['商品名', product.product_name],
    [
      '販売価格',
      product.price === null || product.price === undefined ? '' : `¥${product.price.toLocaleString('ja-JP')}`,
    ],
    ['ショップ', product.shop_name ?? ''],
  ];
  return (
    <View style={styles.product}>
      <View style={styles.productHeading}>
        <AppText size="lg" weight="extrabold" accessibilityRole="header">
          商品情報
        </AppText>
        <Tag label={service} />
      </View>
      <View style={styles.specs}>
        {rows.map(([label, value]) => (
          <View key={label} style={styles.spec}>
            <AppText size="md" weight="bold" color={colors.textMuted} style={styles.specLabel}>
              {label}
            </AppText>
            <AppText size="md" weight="semibold" style={styles.specValue}>
              {value || '—'}
            </AppText>
          </View>
        ))}
      </View>
      <AppText size="xs" color={colors.textMuted} style={styles.productNote}>
        {`出典：${service}（${formatJapaneseDate(toJstDate(new Date(product.fetched_at)))} 取得）\n販売価格は取得日時点のもので、購入価格とは異なる場合があります。`}
      </AppText>
      {url && (
        <Pressable
          onPress={() => detail.openProductPage(url)}
          accessibilityRole="link"
          accessibilityLabel={`${service}の商品ページを開く`}
          style={({ pressed }) => [styles.productLink, pressed && styles.pressed]}
        >
          <Icon name="external" size={22} />
          <AppText size="md" weight="extrabold" style={styles.productLinkText}>
            商品ページを開く
          </AppText>
          <Icon name="right" size={18} />
        </Pressable>
      )}
      <PillButton
        label="商品情報の連携を解除"
        icon="close"
        onPress={detail.confirmUnlink}
        disabled={detail.busy !== null}
        submit
        style={styles.unlink}
      />
    </View>
  );
}

/**
 * 操作のエラーのコンポーネントです。
 * 競合（ほかの端末での変更）なら、最新の内容を読み込めるようにします。
 *
 * @param props - エラーの説明・読み込み直す処理
 * @returns 描画する要素
 */
function ActionError({ error, onReload }: { error: ErrorDescription; onReload: () => void }) {
  return (
    <View style={styles.notice}>
      <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert">
        {error.message}
      </AppText>
      {error.action === 'reload' && (
        <PillButton label="最新の内容を読み込む" icon="refresh" onPress={onReload} submit />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    paddingVertical: 25,
  },
  photo: {
    aspectRatio: 1.35,
    borderRadius: radius.xxl,
  },
  title: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginHorizontal: 3,
    marginBottom: spacing.sm,
  },
  name: {
    flex: 1,
  },
  specs: {
    paddingHorizontal: 5,
  },
  spec: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: spacing.sm,
    paddingHorizontal: 3,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: colors.border,
  },
  specLabel: {
    width: '32%',
  },
  specValue: {
    flex: 1,
  },
  product: {
    marginTop: spacing.xl,
  },
  productHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: 3,
    marginBottom: spacing.xs,
  },
  productNote: {
    marginTop: spacing.xs,
    marginHorizontal: 3,
  },
  productLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 52,
    marginTop: spacing.md,
    marginHorizontal: 3,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.surfaceBright,
  },
  productLinkText: {
    flex: 1,
  },
  pressed: {
    opacity: 0.8,
  },
  actions: {
    flexDirection: 'row',
    // 幅の狭い画面では、ボタンの文字が切れないよう 2 段に折り返す
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xxl,
    marginHorizontal: 3,
  },
  action: {
    flexGrow: 1,
    flexBasis: 0,
    minWidth: 160,
  },
  caption: {
    marginTop: spacing.sm,
  },
  notice: {
    gap: spacing.sm,
    marginTop: spacing.md,
    marginHorizontal: 3,
  },
  unlink: {
    marginTop: spacing.sm,
    marginHorizontal: 3,
  },
  loading: {
    paddingVertical: spacing.xxl,
  },
});
