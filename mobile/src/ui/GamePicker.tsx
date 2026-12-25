import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { GAME_IDS, modelOf, type CustomGame, type GameChoice } from '../core/games';
import { t } from '../i18n';
import { gameName } from '../state/appData';
import { useCustomGames } from '../state/customGames';
import { setGameHidden, useHiddenGames } from '../state/hiddenGames';
import { usePrefs } from '../state/prefs';
import { confirmDeleteGame } from './confirmDeleteGame';
import { FieldLabel } from './Field';
import { Icon } from './Icon';
import { haptic } from './haptics';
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
  onEdit: (game: CustomGame) => void;
}

const keyOf = (game: GameChoice) => (typeof game === 'string' ? game : (game?.id ?? 'none'));

export function GamePicker({ value, onChange, onCreate, onEdit }: GamePickerProps) {
  const p = usePalette();
  const { hints } = usePrefs();
  const hidden = useHiddenGames();
  const choices: GameChoice[] = [null, ...useCustomGames(), ...GAME_IDS.filter(id => !hidden.includes(id))];

  /** Un modèle retiré de la liste ne doit pas rester choisi. */
  const deselect = (game: GameChoice) => {
    if (keyOf(game) === keyOf(value)) onChange(null);
  };
  /** Un modèle fourni se masque ; un modèle personnel se modifie ou se supprime. */
  const openOptions = (game: NonNullable<GameChoice>) => {
    haptic.key();
    const cancel = { text: t.common.cancel, style: 'cancel' } as const;
    if (typeof game === 'string') {
      const hide = () => {
        setGameHidden(game, true);
        deselect(game);
      };
      Alert.alert(gameName(game), t.games.hideMessage, [cancel, { text: t.games.hide, onPress: hide }], { cancelable: true });
      return;
    }
    Alert.alert(
      gameName(game),
      undefined,
      [
        cancel,
        { text: t.common.delete, style: 'destructive', onPress: () => confirmDeleteGame(game, () => deselect(game)) },
        { text: t.gameForm.edit, onPress: () => onEdit(game) },
      ],
      { cancelable: true },
    );
  };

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
              accessibilityActions={game ? [{ name: 'options', label: t.games.options }] : undefined}
              onAccessibilityAction={() => game && openOptions(game)}
              onPress={() => onChange(game)}
              onLongPress={game ? () => openOptions(game) : undefined}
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
      {hints && <Text style={[styles.hint, { color: p.textMuted }]}>{t.games.longPressHint}</Text>}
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
  hint: { fontSize: 13, lineHeight: 18, marginTop: 4 },
  pressed: { opacity: 0.6 },
});
