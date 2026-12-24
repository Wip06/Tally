import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GAME_IDS, modelOf, type GameChoice } from '../core/games';
import { t } from '../i18n';
import { gameName } from '../state/appData';
import { useCustomGames } from '../state/customGames';
import { FieldLabel } from './Field';
import { Icon } from './Icon';
import { usePalette } from './theme';

/** « Manches · 4 joueurs · le plus petit score gagne ». L'objectif a son propre champ dans le panneau. */
function describeGame(game: NonNullable<GameChoice>): string {
  const { mode, sides, count, lowestWins, countdown } = modelOf(game);
  return [
    t.modes[mode],
    sides === 'teams' ? t.games.teams(count) : t.games.players(count),
    lowestWins ? t.games.lowest : countdown ? t.games.countdown : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

interface GamePickerProps {
  value: GameChoice;
  onChange: (value: GameChoice) => void;
  onCreate: () => void;
}

const keyOf = (game: GameChoice) => (typeof game === 'string' ? game : (game?.id ?? 'none'));

export function GamePicker({ value, onChange, onCreate }: GamePickerProps) {
  const p = usePalette();
  const choices: GameChoice[] = [null, ...useCustomGames(), ...GAME_IDS];
  return (
    <View>
      <FieldLabel>{t.games.title}</FieldLabel>
      <View style={styles.chips}>
        {choices.map(game => {
          const selected = keyOf(game) === keyOf(value);
          return (
            <Pressable
              key={keyOf(game)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityHint={game ? describeGame(game) : t.games.noneHint}
              onPress={() => onChange(game)}
              style={({ pressed }) => [styles.chip, { backgroundColor: selected ? p.primary : p.bg1 }, pressed && styles.pressed]}
            >
              <Text style={[styles.label, { color: selected ? p.primaryContrast : p.text }]}>{game ? gameName(game) : t.games.none}</Text>
            </Pressable>
          );
        })}
        <Pressable
          accessibilityRole="button"
          onPress={onCreate}
          style={({ pressed }) => [styles.chip, styles.create, { borderColor: p.primary }, pressed && styles.pressed]}
        >
          <Icon name="plus" size={16} color={p.textStrong} />
          <Text style={[styles.label, { color: p.textStrong }]}>{t.games.create}</Text>
        </Pressable>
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
  create: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5 },
  label: { fontSize: 15, fontWeight: '600' },
  // Deux lignes réservées : le panneau ne change pas de hauteur d'un modèle à l'autre.
  summary: { fontSize: 13, lineHeight: 18, minHeight: 36, marginTop: 10 },
  pressed: { opacity: 0.6 },
});
