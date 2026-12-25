import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon, Photo, PillButton, Screen, WarmSurface } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { useAlbum } from '../hooks/useAlbum';
import type { RegistrationPhoto } from '../types';
import { CheckMark } from './CheckMark';
import { RegistrationHeader } from './RegistrationHeader';
import { StepHeading } from './StepHeading';

const COLUMNS = 3;
/** タイルの間隔。各タイルの左右に半分ずつ余白を取り、列幅を均等にする */
const GAP = spacing.sm;

/** 画像の選択画面（アルバムから複数枚選べる）。アルバムはモックの画像を表示する。 */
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
          <WarmSurface style={styles.empty}>
            <Icon name="image" size={36} />
            <AppText size="xl" weight="extrabold" align="center" style={styles.emptyTitle}>
              画像がありません
            </AppText>
            <AppText size="sm" align="center" style={styles.emptyMessage}>
              {'アルバムに画像がありません。\nカメラで撮影して登録できます。'}
            </AppText>
            <PillButton label="カメラで撮影" icon="camera" variant="primary" onPress={album.openCamera} />
          </WarmSurface>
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
    alignItems: 'center',
    marginHorizontal: GAP / 2,
    paddingVertical: 28,
    paddingHorizontal: spacing.md,
  },
  emptyTitle: {
    marginTop: spacing.sm,
  },
  emptyMessage: {
    marginTop: 9,
    marginBottom: spacing.lg,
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
