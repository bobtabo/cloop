/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Region } from '@cloop/shared';

import type { ReactNode } from 'react';

import { useMemo } from 'react';

import { Pressable, StyleSheet, View } from 'react-native';

import { ItemPickerDialog } from '@/features/closet';
import {
  AppText,
  Dialog,
  EmptyState,
  Icon,
  IconButton,
  OptionList,
  Photo,
  PillButton,
  Screen,
  ScreenHeader,
  SelectField,
  ToggleChip,
  type IconName,
} from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { useSuggestionConditions } from '../hooks/useSuggestionConditions';
import type { PickedItem } from '../types';

/**
 * 提案条件の入力画面のコンポーネントです（#2 §2.2）。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function SuggestionConditionScreen() {
  const form = useSuggestionConditions();

  if (form.closetEmpty) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title="コーディネート提案" onBack={form.back} />
        <EmptyState
          icon="closet"
          title="アイテムがありません"
          message={'コーディネートを提案するには、\nクローゼットにアイテムを登録してください。'}
          action={<PillButton label="アイテムを登録" icon="plus" variant="primary" onPress={form.openRegistration} />}
        />
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="コーディネート提案" onBack={form.back} />
      {form.notice && (
        <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert" style={styles.notice}>
          {form.notice}
        </AppText>
      )}

      <Field icon="calendar" label="着用予定日">
        <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="着用予定日">
          {form.dayOptions.map((option) => (
            <ToggleChip
              key={option.value}
              label={option.label}
              role="radio"
              selected={form.day === option.value}
              onPress={() => form.setDay(option.value)}
              style={styles.chip}
            />
          ))}
        </View>
      </Field>

      <Field icon="pin" label="活動地域">
        <SelectField accessibilityLabel="活動地域" value={form.regionLabel} onPress={() => form.openDialog('area')} />
      </Field>

      <Field icon="temperature" label="着用シーン（任意）">
        <SelectField accessibilityLabel="着用シーン" value={form.sceneLabel} onPress={() => form.openDialog('scene')} />
      </Field>

      <Field icon="closet" label="着用したいアイテム（任意）">
        <ItemList
          items={form.wanted}
          onRemove={form.toggleWanted}
          onAdd={() => form.openDialog('want')}
          addLabel="着用したいアイテムを追加"
        />
      </Field>

      <Field icon="close" label="避けたいアイテム（任意）">
        <ItemList
          items={form.avoided}
          onRemove={form.toggleAvoided}
          onAdd={() => form.openDialog('avoid')}
          addLabel="避けたいアイテムを追加"
        />
      </Field>

      <PillButton label="提案する" variant="primary" size="lg" onPress={form.submit} submit style={styles.submit} />
      {form.hasPrevious && (
        <PillButton label="前回の提案結果を見る" icon="history" onPress={form.showPrevious} style={styles.previous} />
      )}

      <Dialog visible={form.dialog === 'area'} title="活動地域" onClose={form.closeDialog}>
        <OptionList options={form.areas} labelOf={Region.label} selected={form.region} onSelect={form.setRegion} />
      </Dialog>
      <Dialog visible={form.dialog === 'scene'} title="着用シーン" onClose={form.closeDialog}>
        <OptionList options={form.scenes} labelOf={form.sceneLabelOf} selected={form.scene} onSelect={form.setScene} />
      </Dialog>
      <ItemPickerDialog
        visible={form.dialog === 'want'}
        title="着用したいアイテム"
        selected={form.wanted}
        excluded={form.avoided}
        max={form.maxPicked}
        onToggle={form.toggleWanted}
        onClose={form.closeDialog}
      />
      <ItemPickerDialog
        visible={form.dialog === 'avoid'}
        title="避けたいアイテム"
        selected={form.avoided}
        excluded={form.wanted}
        max={form.maxPicked}
        onToggle={form.toggleAvoided}
        onClose={form.closeDialog}
      />
    </Screen>
  );
}

/**
 * 入力項目（アイコン・項目名・入力欄）のコンポーネントです。
 *
 * @param props - アイコン・項目名・入力欄
 * @returns 描画する要素
 */
function Field({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <View style={styles.fieldLabel}>
        <Icon name={icon} size={22} />
        <AppText size="md" weight="extrabold">
          {label}
        </AppText>
      </View>
      <View style={styles.fieldBody}>{children}</View>
    </View>
  );
}

type ItemListProps = {
  items: readonly PickedItem[];
  onRemove: (item: PickedItem) => void;
  onAdd: () => void;
  addLabel: string;
};

/**
 * 指定したアイテムの一覧（× で外す）と、追加ボタンのコンポーネントです。
 *
 * @param props - アイテム・外すときと追加するときの処理・追加ボタンの文言
 * @returns 描画する要素
 */
function ItemList({ items, onRemove, onAdd, addLabel }: ItemListProps) {
  return (
    <View style={styles.itemList}>
      {items.map((item) => (
        <PickedRow key={item.id} item={item} onRemove={() => onRemove(item)} />
      ))}
      <Pressable
        onPress={onAdd}
        accessibilityRole="button"
        accessibilityLabel={addLabel}
        style={({ pressed }) => [styles.add, pressed && styles.pressed]}
      >
        <Icon name="plus" size={18} />
        <AppText size="sm" weight="bold">
          追加
        </AppText>
      </Pressable>
    </View>
  );
}

/**
 * 指定したアイテムの 1 行のコンポーネントです。
 *
 * @param props - アイテム・外すときの処理
 * @returns 描画する要素
 */
function PickedRow({ item, onRemove }: { item: PickedItem; onRemove: () => void }) {
  const source = useMemo(() => (item.image_url ? { uri: item.image_url } : undefined), [item.image_url]);
  return (
    <View style={styles.itemRow}>
      <Photo source={source} alt={item.name} fit="contain" style={styles.itemPhoto} />
      <AppText size="md" weight="semibold" style={styles.itemName}>
        {item.name}
      </AppText>
      <IconButton icon="close" label={`${item.name}を外す`} size={20} onPress={onRemove} />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    marginBottom: spacing.md,
  },
  fieldLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  fieldBody: {
    marginLeft: 30,
  },
  chips: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  chip: {
    flex: 1,
  },
  itemList: {
    gap: spacing.xs,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.inputBackground,
  },
  itemPhoto: {
    width: 36,
    height: 36,
    borderRadius: radius.sm / 2,
  },
  itemName: {
    flex: 1,
  },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 44,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderControl,
  },
  pressed: {
    opacity: 0.7,
  },
  submit: {
    marginTop: spacing.sm,
  },
  previous: {
    marginTop: spacing.sm,
  },
  notice: {
    marginBottom: spacing.md,
    marginHorizontal: spacing.xs,
  },
});
