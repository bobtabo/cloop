import { Region, Scene } from '@cloop/shared';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Item } from '@/features/closet/types';
import {
  AppText,
  Dialog,
  Icon,
  IconButton,
  OptionList,
  Photo,
  PillButton,
  Screen,
  ScreenHeader,
  SelectField,
  ToggleChip,
  WarmSurface,
  type IconName,
} from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { useSuggestionConditions } from '../hooks/useSuggestionConditions';
import { ItemPickerDialog } from './ItemPickerDialog';

/** 提案条件の入力画面（#2 §2.2）。 */
export function SuggestionConditionScreen() {
  const form = useSuggestionConditions();
  const { conditions } = form;

  if (form.closetEmpty) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title="コーディネート提案" onBack={form.back} />
        <WarmSurface style={styles.empty}>
          <Icon name="closet" size={36} />
          <AppText size="xl" weight="extrabold" align="center" style={styles.emptyTitle}>
            アイテムがありません
          </AppText>
          <AppText size="sm" align="center" style={styles.emptyMessage}>
            {'コーディネートを提案するには、\nクローゼットにアイテムを登録してください。'}
          </AppText>
          <PillButton label="アイテムを登録" icon="plus" variant="primary" onPress={form.openRegistration} />
        </WarmSurface>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="コーディネート提案" onBack={form.back} />

      <Field icon="calendar" label="着用予定日">
        <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="着用予定日">
          {form.dayOptions.map((option) => (
            <ToggleChip
              key={option.value}
              label={option.label}
              role="radio"
              selected={conditions.day === option.value}
              onPress={() => form.setCondition('day', option.value)}
              style={styles.chip}
            />
          ))}
        </View>
      </Field>

      <Field icon="pin" label="活動地域">
        <SelectField
          accessibilityLabel="活動地域"
          value={Region.label(conditions.area)}
          onPress={() => form.openDialog('area')}
        />
      </Field>

      <Field icon="temperature" label="着用シーン（TPO）">
        <SelectField
          accessibilityLabel="着用シーン"
          value={Scene.label(conditions.scene)}
          onPress={() => form.openDialog('scene')}
        />
      </Field>

      <Field icon="closet" label="着用したいアイテム（任意）">
        <ItemList
          items={form.wantItems}
          onRemove={form.toggleWant}
          onAdd={() => form.openDialog('want')}
          addLabel="着用したいアイテムを追加"
        />
      </Field>

      <Field icon="close" label="避けたいアイテム（任意）">
        <ItemList
          items={form.avoidItems}
          onRemove={form.toggleAvoid}
          onAdd={() => form.openDialog('avoid')}
          addLabel="避けたいアイテムを追加"
        />
      </Field>

      <PillButton label="提案する" variant="primary" size="lg" onPress={form.submit} style={styles.submit} />

      <Dialog visible={form.dialog === 'area'} title="活動地域" onClose={form.closeDialog}>
        <OptionList
          options={form.areas}
          labelOf={Region.label}
          selected={conditions.area}
          onSelect={(value) => {
            form.setCondition('area', value);
            form.closeDialog();
          }}
        />
      </Dialog>
      <Dialog visible={form.dialog === 'scene'} title="着用シーン" onClose={form.closeDialog}>
        <OptionList
          options={form.scenes}
          labelOf={Scene.label}
          selected={conditions.scene}
          onSelect={(value) => {
            form.setCondition('scene', value);
            form.closeDialog();
          }}
        />
      </Dialog>
      <ItemPickerDialog
        visible={form.dialog === 'want'}
        title="着用したいアイテム"
        items={form.pickableItems('want')}
        isSelected={(id) => conditions.wantItemIds.includes(id)}
        onToggle={form.toggleWant}
        onClose={form.closeDialog}
      />
      <ItemPickerDialog
        visible={form.dialog === 'avoid'}
        title="避けたいアイテム"
        items={form.pickableItems('avoid')}
        isSelected={(id) => conditions.avoidItemIds.includes(id)}
        onToggle={form.toggleAvoid}
        onClose={form.closeDialog}
      />
    </Screen>
  );
}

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

type ItemListProps = { items: Item[]; onRemove: (id: string) => void; onAdd: () => void; addLabel: string };

/** 指定したアイテムの一覧（× で外す）と、追加ボタン */
function ItemList({ items, onRemove, onAdd, addLabel }: ItemListProps) {
  return (
    <View style={styles.itemList}>
      {items.map((item) => (
        <View key={item.id} style={styles.itemRow}>
          <Photo source={item.image} alt={item.name} fit="contain" style={styles.itemPhoto} />
          <AppText size="md" weight="semibold" style={styles.itemName}>
            {item.name}
          </AppText>
          <IconButton icon="close" label={`${item.name}を外す`} size={20} onPress={() => onRemove(item.id)} />
        </View>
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

const styles = StyleSheet.create({
  empty: {
    alignItems: 'center',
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
});
