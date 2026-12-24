import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GAME_IDS, GAMES, type GameId } from '../core/games';
import { t } from '../i18n';
import { FieldLabel } from './Field';
import { usePalette } from './theme';

/** « Manches · 4 joueurs · le plus petit score gagne ». L'objectif a son propre champ dans le panneau. */
function describeGame(id: GameId): string {
  const { mode, sides, count, lowestWins, countdown } = GAMES[id];
  return [
    t.modes[mode],
    sides === 'teams' ? t.games.teams(count) : t.games.players(count),
    lowestWins ? t.games.lowest : countdown ? t.games.countdown : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

interface GamePickerProps {
  /** `null` : sans modèle. */
  value: GameId | null;
  onChange: (value: GameId | null) => void;
}

export function GamePicker({ value, onChange }: GamePickerProps) {
  const p = usePalette();
  return (
    <View>
      <FieldLabel>{t.games.title}</FieldLabel>
      <View style={styles.chips}>
        {[null, ...GAME_IDS].map(id => {
          const selected = id === value;
          return (
            <Pressable
              key={id ?? 'none'}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityHint={id ? describeGame(id) : t.games.noneHint}
              onPress={() => onChange(id)}
              style={({ pressed }) => [styles.chip, { backgroundColor: selected ? p.primary : p.bg1 }, pressed && styles.pressed]}
            >
              <Text style={[styles.label, { color: selected ? p.primaryContrast : p.text }]}>{id ? t.games.names[id] : t.games.none}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text accessibilityLiveRegion="polite" style={[styles.summary, { color: p.textMuted }]}>
        {value ? describeGame(value) : t.games.noneHint}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 999 },
  label: { fontSize: 15, fontWeight: '600' },
  // Deux lignes réservées : le panneau ne change pas de hauteur d'un modèle à l'autre.
  summary: { fontSize: 13, lineHeight: 18, minHeight: 36, marginTop: 10 },
  pressed: { opacity: 0.6 },
});
