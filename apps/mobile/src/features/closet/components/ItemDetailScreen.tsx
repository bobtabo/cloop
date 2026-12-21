import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Dialog,
  DialogMessage,
  Dots,
  IconButton,
  LoadingOverlay,
  Photo,
  PillButton,
  Screen,
  Toolbar,
} from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { useItemDetail } from '../hooks/useItemDetail';
import { ItemFormDialog } from './ItemFormDialog';

/** アイテム詳細画面。 */
export function ItemDetailScreen({ id }: { id: string }) {
  const detail = useItemDetail(id);
  const { item } = detail;

  if (!item) {
    return (
      <Screen edges={['top', 'bottom']}>
        <Toolbar onBack={detail.back} />
        <AppText size="sm" align="center" style={styles.empty}>
          アイテムが見つかりません。
        </AppText>
      </Screen>
    );
  }

  const photo = detail.photos[detail.photoIndex] ?? detail.photos[0];
  const specs = [
    ['カラー', item.color],
    ['素材', item.material],
    ['シーズン', item.season],
    ['ブランド', item.brand],
  ] as const;

  return (
    <Screen edges={['top', 'bottom']}>
      <Toolbar
        onBack={detail.back}
        right={<IconButton icon="more" label="アイテムのメニュー" onPress={detail.openMenu} />}
      />
      <Photo source={photo?.source} alt={item.name} fit="contain" zoom={photo?.zoom} style={styles.photo} />
      {detail.photos.length > 1 && (
        <Dots total={detail.photos.length} active={detail.photoIndex} onSelect={detail.setPhotoIndex} label="アイテム画像" />
      )}
      <View style={styles.title}>
        <AppText size="title" weight="extrabold" accessibilityRole="header" style={styles.name}>
          {item.name}
        </AppText>
        <IconButton
          icon="heart"
          label="お気に入り"
          size={32}
          selected={detail.isFavorite}
          color={detail.isFavorite ? colors.danger : colors.text}
          fill={detail.isFavorite ? colors.favorite : undefined}
          onPress={detail.toggleFavorite}
        />
      </View>
      <View style={styles.specs}>
        {specs.map(([label, value]) => (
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
      <View style={styles.actions}>
        <PillButton
          label="商品情報を取得"
          icon="link"
          onPress={detail.fetchProductInfo}
          disabled={detail.searching}
          style={styles.action}
        />
        <PillButton label="編集" icon="edit" variant="primary" onPress={detail.openEdit} style={styles.action} />
      </View>
      <AppText size="xs" color={colors.textMuted} align="center" style={styles.caption}>
        {`${detail.productServices}で商品を検索し、\nアイテム情報を商品情報で上書きします。`}
      </AppText>
      <LoadingOverlay visible={detail.searching} message="商品情報を検索中…" description={detail.productServices} />

      <Dialog visible={detail.dialog === 'menu'} title="アイテムのメニュー" onClose={detail.closeDialog}>
        <PillButton label="アイテムを削除" icon="trash" variant="danger" onPress={detail.confirmRemove} />
      </Dialog>
      <Dialog
        visible={detail.dialog === 'confirmRemove'}
        title="アイテムを削除"
        onClose={detail.closeDialog}
        submit={{ label: '削除する', onPress: detail.remove, variant: 'danger' }}
      >
        <DialogMessage>このアイテムをクローゼットから削除しますか？</DialogMessage>
      </Dialog>
      <ItemFormDialog
        visible={detail.dialog === 'edit'}
        item={item}
        onClose={detail.closeDialog}
        onSubmit={detail.submitEdit}
      />
    </Screen>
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
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xxl,
    marginHorizontal: 3,
  },
  action: {
    flex: 1,
  },
  caption: {
    marginTop: spacing.sm,
  },
});
