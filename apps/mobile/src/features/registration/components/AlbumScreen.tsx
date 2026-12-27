/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { EmptyState, Photo, PillButton, Screen } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { useAlbum } from '../hooks/useAlbum';
import type { RegistrationPhoto } from '../types';
import { CheckMark } from './CheckMark';
import { RegistrationHeader } from './RegistrationHeader';
import { StepHeading } from './StepHeading';

const COLUMNS = 3;
/** タイルの間隔。各タイルの左右に半分ずつ余白を取り、列幅を均等にする */
const GAP = spacing.sm;

/**
 * 画像の選択画面のコンポーネントです（アルバムから複数枚選べます）。アルバムは、モックの画像を表示します。
 *
 * @param props - 確認画面からの画像の追加か
 * @returns 描画する要素
 */
export function AlbumScreen({ adding = false }: { adding?: boolean }) {
  const album = useAlbum(adding);

  return (
    <Screen scroll={false} edges={['top', 'bottom']}>
      <RegistrationHeader onBack={album.back} />
      <FlatList
        data={album.photos}
        keyExtractor={(photo) => photo.id}
        numColumns={COLUMNS}
        columnWrapperStyle={styles.row}
        showsVerticalScrollIndicator={false}
        style={styles.grid}
        ListHeaderComponent={
          <StepHeading title="画像を選択" description={'登録したい画像を選びます。\n複数枚選べます。'} />
        }
        ListEmptyComponent={
          <EmptyState
            icon="image"
            title="画像がありません"
            message={'アルバムに画像がありません。\nカメラで撮影して登録できます。'}
            action={<PillButton label="カメラで撮影" icon="camera" variant="primary" onPress={album.openCamera} />}
            style={styles.empty}
          />
        }
        renderItem={({ item }) => (
          <AlbumTile photo={item} selected={album.isSelected(item.id)} onPress={() => album.toggle(item.id)} />
        )}
      />
      {!album.isEmpty && (
        <PillButton
          label={`選択（${album.selectedCount}枚）`}
          variant="primary"
          size="lg"
          disabled={album.selectedCount === 0}
          onPress={album.submit}
          style={styles.submit}
        />
      )}
    </Screen>
  );
}

/**
 * アルバムの画像の 1 枚のコンポーネントです。
 *
 * @param props - 画像・選択中か・押したときの処理
 * @returns 描画する要素
 */
function AlbumTile({ photo, selected, onPress }: { photo: RegistrationPhoto; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityLabel={photo.alt}
      accessibilityState={{ checked: selected }}
      style={styles.tile}
    >
      <View style={[styles.frame, selected && styles.selected]}>
        <Photo source={photo.image} style={styles.photo} />
        {selected && (
          <View style={styles.check}>
            <CheckMark checked size={22} />
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  empty: {
    marginHorizontal: GAP / 2,
  },
  grid: {
    marginHorizontal: -GAP / 2,
  },
  row: {
    marginBottom: GAP,
  },
  tile: {
    width: `${100 / COLUMNS}%`,
    paddingHorizontal: GAP / 2,
  },
  frame: {
    borderRadius: radius.md,
    borderWidth: 2.5,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  selected: {
    borderColor: colors.primary,
  },
  photo: {
    aspectRatio: 1,
  },
  check: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
  },
  submit: {
    marginVertical: spacing.md,
  },
});
