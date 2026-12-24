import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { DARTS_PER_TURN } from '../core/darts';
import { countdownStart, roundsOf, shownScore, tally, type Round } from '../core/rounds';
import { formatPadInput, pressKey, previewScore, toggleSign, type PadKey } from '../core/scorePad';
import { prefersDarkText, type Counter } from '../core/shared';
import { t } from '../i18n';
import { setPref, usePrefs } from '../state/prefs';
import { Button } from './Button';
import { Dartboard, type Dart } from './Dartboard';
import { haptic } from './haptics';
import { Icon } from './Icon';
import { columnWidth, signed } from './RoundTable';
import { Segmented } from './Segmented';
import { Sheet } from './Sheet';
import { RADIUS, usePalette } from './theme';

type RoundKey = Exclude<PadKey, '*'> | 'sign' | 'next';

const ROWS: readonly (readonly RoundKey[])[] = [
  ['7', '8', '9', 'erase'],
  ['4', '5', '6', '+'],
  ['1', '2', '3', '-'],
  ['clear', '0', 'sign', 'next'],
];
const TILE_GAP = 6;
const ENTRY_OPTIONS = [
  { value: 'board', label: t.darts.target },
  { value: 'keypad', label: t.darts.keypad },
] as const;

interface RoundSheetProps {
  counter: Counter;
  /** Manche à corriger, `'new'` pour en ajouter une, `null` : panneau fermé. */
  round: number | 'new' | null;
  onClose: () => void;
  /** `null` : supprimer la manche. */
  onSubmit: (index: number | null, round: Round | null) => void;
}

export function RoundSheet({ counter, round, onClose, onSubmit }: RoundSheetProps) {
  const count = roundsOf(counter).length;
  const title = round === null ? '' : round === 'new' ? t.rounds.number(count + 1) : t.rounds.correct(round + 1);
  return (
    <Sheet visible={round !== null} title={title} onClose={onClose}>
      {round !== null && <Entry counter={counter} index={round === 'new' ? null : round} onClose={onClose} onSubmit={onSubmit} />}
    </Sheet>
  );
}

function Entry({ counter, index, onClose, onSubmit }: Omit<RoundSheetProps, 'round'> & { index: number | null }) {
  const p = usePalette();
  const { teams } = counter;
  const [saved] = useState<Round>(() => (index === null ? {} : (roundsOf(counter)[index] ?? {})));
  const [inputs, setInputs] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(saved).map(([id, value]) => [id, String(value)])),
  );
  const [activeId, setActiveId] = useState(teams[0].id);
  // Le premier chiffre tapé sur un score déjà rempli le remplace.
  const [fresh, setFresh] = useState(true);

  const inputOf = (id: string) => inputs[id] ?? '';
  const valueOf = (id: string) => previewScore(inputOf(id), 0);
  const activeIndex = teams.findIndex(team => team.id === activeId);
  // Les équipes restantes, à partir de la suivante.
  const following = [...teams.slice(activeIndex + 1), ...teams.slice(0, activeIndex)];
  const nextTeam = following.find(team => !inputOf(team.id));

  const start = countdownStart(counter);
  /** Total de l'équipe si on validait la saisie telle quelle. */
  const preview = (id: string) => {
    const values = roundsOf(counter).map(round => round[id]);
    values.splice(index ?? values.length, 1, valueOf(id));
    const { total, busts } = tally(values, start);
    if (start === null) return t.rounds.total(signed(total));
    return busts[index ?? values.length - 1] ? t.rounds.bust : t.rounds.left(signed(shownScore(total, start)));
  };

  const activate = (id: string) => {
    setActiveId(id);
    setFresh(true);
  };

  const press = (key: RoundKey) => {
    haptic.key();
    const input = inputOf(activeId);
    if (key === 'next') {
      // Passer sans rien saisir vaut zéro.
      const complete = { ...inputs, [activeId]: String(valueOf(activeId)) };
      setInputs(complete);
      if (nextTeam) {
        activate(nextTeam.id);
        return;
      }
      onSubmit(index, Object.fromEntries(teams.map(team => [team.id, previewScore(complete[team.id] ?? '', 0)])));
      onClose();
      return;
    }
    const replaces = fresh && /\d/.test(key);
    setFresh(false);
    // Un total tapé remplace les fléchettes plantées.
    setDarts({ ...darts, [activeId]: [] });
    setInputs({ ...inputs, [activeId]: key === 'sign' ? toggleSign(input) : pressKey(replaces ? '' : input, key) });
  };

  const board = usePrefs().dartboard && start !== null;
  const [darts, setDarts] = useState<Record<string, Dart[]>>({});
  const thrown = darts[activeId] ?? [];
  const window = useWindowDimensions();
  const boardSize = Math.min(window.width - 40, window.height * 0.42);
  /** Le score de l'équipe suit ses fléchettes ; sans fléchette, il redevient à saisir. */
  const throwDarts = (next: Dart[]) => {
    setDarts({ ...darts, [activeId]: next });
    setInputs({ ...inputs, [activeId]: next.length ? String(next.reduce((sum, dart) => sum + dart.points, 0)) : '' });
  };

  // Au-delà de quatre équipes les cases défilent : celle qu'on remplit reste visible.
  const [available, setAvailable] = useState(0);
  const width = columnWidth(available, teams.length);
  const strip = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (!available) return;
    strip.current?.scrollTo({ x: Math.max(0, activeIndex * (width + TILE_GAP) - (available - width) / 2), animated: true });
  }, [activeIndex, width, available]);

  const label = (key: RoundKey) =>
    ({ erase: t.pad.erase, clear: 'C', sign: '±', '-': '−', next: nextTeam ? t.rounds.next : t.pad.confirm })[key as string] ?? key;

  return (
    <View style={styles.entry}>
      <ScrollView
        ref={strip}
        horizontal
        bounces={false}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.teams}
        onLayout={event => setAvailable(event.nativeEvent.layout.width)}
      >
        {teams.map(team => {
          const ink = prefersDarkText(team.color) ? p.inkDark : '#ffffff';
          const input = inputOf(team.id);
          const active = team.id === activeId;
          return (
            <Pressable
              key={team.id}
              testID={`round-team-${team.name}`}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${team.name}, ${input ? signed(valueOf(team.id)) : t.rounds.toEnter}, ${preview(team.id)}`}
              onPress={() => activate(team.id)}
              style={[styles.team, { width, backgroundColor: team.color, borderColor: active ? p.textStrong : team.color }]}
            >
              <Text style={[styles.name, { color: ink }]} numberOfLines={1}>
                {team.name}
              </Text>
              <Text style={[styles.value, { color: ink }]} numberOfLines={1} adjustsFontSizeToFit>
                {/^-?\d+$/.test(input) ? signed(Number(input)) : input ? formatPadInput(input) : '–'}
              </Text>
              <Text style={[styles.total, { color: ink }]} numberOfLines={1} adjustsFontSizeToFit>
                {preview(team.id)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {start === null ? (
        <Text style={[styles.sum, { color: p.text }]}>
          {t.rounds.sum(signed(teams.reduce((sum, team) => sum + valueOf(team.id), 0)))}
        </Text>
      ) : (
        <Segmented
          options={ENTRY_OPTIONS}
          value={board ? 'board' : 'keypad'}
          onChange={value => setPref('dartboard', value === 'board')}
        />
      )}
      {board && (
        <>
          <Dartboard
            size={boardSize}
            darts={thrown}
            enabled={thrown.length < DARTS_PER_TURN}
            onDart={dart => throwDarts([...thrown, dart])}
          />
          <View style={styles.row}>
            {Array.from({ length: DARTS_PER_TURN }, (_, i) => (
              <View
                key={i}
                accessible
                accessibilityLabel={t.darts.dart(i + 1, thrown[i]?.label ?? t.darts.toThrow)}
                style={[styles.slot, { borderColor: thrown[i] ? p.primary : p.border }]}
              >
                <Text style={[styles.slotText, { color: thrown[i] ? p.textStrong : p.textMuted }]}>{thrown[i]?.label ?? '–'}</Text>
              </View>
            ))}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.darts.remove}
              accessibilityState={{ disabled: !thrown.length }}
              disabled={!thrown.length}
              onPress={() => {
                haptic.key();
                throwDarts(thrown.slice(0, -1));
              }}
              style={({ pressed }) => [styles.key, { backgroundColor: p.bg1 }, (pressed || !thrown.length) && styles.pressed]}
            >
              <Icon name="erase" color={p.textMuted} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={label('next')}
              onPress={() => press('next')}
              style={({ pressed }) => [styles.key, { backgroundColor: p.primary }, pressed && styles.pressed]}
            >
              <Icon name={nextTeam ? 'forward' : 'check'} size={26} color={p.primaryContrast} />
            </Pressable>
          </View>
        </>
      )}
      {!board && ROWS.map((row, i) => (
        <View key={i} style={styles.row}>
          {row.map(key => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={key === 'sign' ? t.rounds.sign : label(key)}
              onPress={() => press(key)}
              style={({ pressed }) => [styles.key, { backgroundColor: key === 'next' ? p.primary : p.bg1 }, pressed && styles.pressed]}
            >
              {key === 'erase' ? (
                <Icon name="erase" color={p.textMuted} />
              ) : key === 'next' ? (
                <Icon name={nextTeam ? 'forward' : 'check'} size={26} color={p.primaryContrast} />
              ) : (
                <Text style={[styles.keyText, { color: /\d/.test(key) ? p.textStrong : p.primary }]}>{label(key)}</Text>
              )}
            </Pressable>
          ))}
        </View>
      ))}
      <View style={styles.row}>
        {index !== null && (
          <Button
            label={t.rounds.delete}
            icon="trash"
            variant="ghost"
            style={styles.action}
            onPress={() => {
              onSubmit(index, null);
              onClose();
            }}
          />
        )}
        <Button label={t.common.cancel} variant="ghost" onPress={onClose} style={index === null ? styles.action : undefined} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  entry: { gap: 8 },
  teams: { gap: TILE_GAP },
  team: { alignItems: 'center', gap: 2, paddingVertical: 8, paddingHorizontal: 4, borderRadius: RADIUS.md, borderWidth: 3 },
  name: { fontSize: 15, fontWeight: '700' },
  value: { fontSize: 26, lineHeight: 32, fontWeight: '800', fontVariant: ['tabular-nums'] },
  total: { fontSize: 13, lineHeight: 17, fontWeight: '600', fontVariant: ['tabular-nums'] },
  sum: { fontSize: 14, fontWeight: '600', marginVertical: 4 },
  row: { flexDirection: 'row', gap: 8 },
  key: { flex: 1, height: 54, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  slot: { flex: 1, height: 54, borderRadius: RADIUS.md, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  slotText: { fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
  keyText: { fontSize: 24, fontWeight: '700' },
  action: { flex: 1 },
  pressed: { opacity: 0.6 },
});
