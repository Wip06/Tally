/** Choix des dés, rangé en bas de l'écran : un chevron le déplie et le replie. */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { DIE_KINDS } from '../core/dice/kinds';
import { t } from '../i18n';
import { addDie, MAX_DICE, removeDie, type TableDie } from '../state/dice';
import { haptic } from './haptics';
import { Icon } from './Icon';
import { RADIUS, usePalette } from './theme';

interface DicePickerProps {
  dice: TableDie[];
  open: boolean;
  onToggle: () => void;
  /** Un dé vient d'être choisi : la sélection reste ouverte. */
  onPick: () => void;
}

export function DicePicker({ dice, open, onToggle, onPick }: DicePickerProps) {
  const p = usePalette();
  const full = dice.length >= MAX_DICE;

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={open ? t.diceScreen.hidePicker : t.diceScreen.showPicker}
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        hitSlop={4}
        style={({ pressed }) => [styles.handle, { backgroundColor: p.surface, borderColor: p.border }, pressed && styles.dimmed]}
      >
        <Icon name={open ? 'down' : 'up'} size={22} color={p.text} />
      </Pressable>

      {open && (
        <Animated.View entering={FadeInDown.duration(160)} style={styles.grid}>
          {DIE_KINDS.map(kind => {
            const mine = dice.filter(die => die.kind === kind.id);
            return (
              <Pressable
                key={kind.id}
                accessibilityRole="button"
                accessibilityLabel={t.diceScreen.add(kind.label)}
                accessibilityHint={t.diceScreen.addHint(kind.description)}
                onPress={() => {
                  haptic.key();
                  onPick();
                  addDie(kind.id);
                }}
                onLongPress={() => {
                  if (!mine.length) return;
                  haptic.minus();
                  onPick();
                  removeDie(mine[mine.length - 1].key);
                }}
                style={({ pressed }) => [
                  styles.chip,
                  { backgroundColor: p.surface, borderColor: mine.length ? kind.body : p.border },
                  (pressed || full) && styles.dimmed,
                ]}
              >
                <View style={[styles.swatch, { backgroundColor: kind.body }]} />
                <Text style={[styles.chipText, { color: p.textStrong }]}>{kind.label}</Text>
                {mine.length > 0 && <Text style={[styles.count, { color: p.textMuted }]}>×{mine.length}</Text>}
              </Pressable>
            );
          })}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  handle: { alignSelf: 'center', width: 72, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 15, borderWidth: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 5, paddingHorizontal: 10, paddingTop: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 38, paddingHorizontal: 8, borderRadius: RADIUS.sm, borderWidth: 2 },
  swatch: { width: 10, height: 10, borderRadius: 3, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255, 255, 255, 0.55)' },
  chipText: { fontSize: 14, fontWeight: '700' },
  count: { fontSize: 12, fontWeight: '700' },
  dimmed: { opacity: 0.55 },
});
