import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatPadInput, previewScore, pressKey, type PadKey } from '../core/scorePad';
import { t } from '../i18n';
import type { Team } from '../core/shared';
import { Button } from './Button';
import { haptic } from './haptics';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { RADIUS, usePalette } from './theme';

const ROWS: readonly (readonly [PadKey, string])[][] = [
  [['7', '7'], ['8', '8'], ['9', '9'], ['erase', t.pad.erase]],
  [['4', '4'], ['5', '5'], ['6', '6'], ['+', '+']],
  [['1', '1'], ['2', '2'], ['3', '3'], ['-', '−']],
  [['clear', 'C'], ['0', '0'], ['*', '×']],
];

interface ScorePadSheetProps {
  /** Équipe dont on saisit le score ; `null` : panneau fermé. */
  team: Team | null;
  onClose: () => void;
  onSubmit: (team: Team, score: number) => void;
}

export function ScorePadSheet({ team, onClose, onSubmit }: ScorePadSheetProps) {
  return (
    <Sheet visible={team !== null} title={team?.name ?? ''} onClose={onClose}>
      {team && <Pad key={team.id} team={team} onClose={onClose} onSubmit={onSubmit} />}
    </Sheet>
  );
}

function Pad({ team, onClose, onSubmit }: ScorePadSheetProps & { team: Team }) {
  const p = usePalette();
  const [input, setInput] = useState('');
  const result = previewScore(input, team.score);

  const submit = () => {
    onSubmit(team, result);
    onClose();
  };

  return (
    <View style={styles.pad}>
      <View style={[styles.screen, { backgroundColor: p.bg1 }]}>
        <Text style={[styles.input, { color: p.textMuted }]} numberOfLines={1}>
          {input ? formatPadInput(input) : t.pad.placeholder}
        </Text>
        <Text testID="pad-preview" style={[styles.result, { color: p.textStrong }]} numberOfLines={1} adjustsFontSizeToFit>
          {result === team.score ? team.score : `${team.score} → ${result}`}
        </Text>
      </View>

      {ROWS.map((row, index) => (
        <View key={index} style={styles.row}>
          {row.map(([key, label]) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={label}
              onPress={() => {
                haptic.key();
                setInput(value => pressKey(value, key));
              }}
              style={({ pressed }) => [styles.key, { backgroundColor: p.bg1 }, pressed && styles.pressed]}
            >
              {key === 'erase' ? (
                <Icon name="erase" color={p.textMuted} />
              ) : (
                <Text style={[styles.keyText, { color: /\d/.test(key) ? p.textStrong : p.primary }]}>{label}</Text>
              )}
            </Pressable>
          ))}
          {index === ROWS.length - 1 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.pad.confirm}
              onPress={submit}
              style={({ pressed }) => [styles.key, { backgroundColor: p.primary }, pressed && styles.pressed]}
            >
              <Icon name="check" size={26} color={p.primaryContrast} />
            </Pressable>
          )}
        </View>
      ))}
      <Button label={t.common.cancel} variant="ghost" onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { gap: 8 },
  screen: { borderRadius: RADIUS.md, paddingHorizontal: 16, paddingVertical: 12, gap: 4, alignItems: 'flex-end' },
  input: { fontSize: 15, fontWeight: '600' },
  result: { fontSize: 40, fontWeight: '800', fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', gap: 8 },
  key: { flex: 1, height: 56, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  keyText: { fontSize: 24, fontWeight: '700' },
  pressed: { opacity: 0.6 },
});
