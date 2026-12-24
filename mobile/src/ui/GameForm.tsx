import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { MAX_GAME_NAME, MAX_PLAYERS, MIN_PLAYERS, type CustomGame, type GameModel } from '../core/games';
import { STEPS } from '../core/options';
import { GAME_MODES, type GameMode } from '../core/rounds';
import { t } from '../i18n';
import { deleteCustomGame, saveCustomGame } from '../state/customGames';
import { Button, IconButton } from './Button';
import { Field, FieldLabel } from './Field';
import { Segmented } from './Segmented';
import { SwitchRow } from './SwitchRow';
import { usePalette } from './theme';

const MODE_OPTIONS = GAME_MODES.map(value => ({ value, label: t.modes[value] }));
const STEP_OPTIONS = STEPS.map(step => ({ value: String(step), label: `+${step}` }));
const SIDE_OPTIONS = [
  { value: 'players', label: t.gameForm.players },
  { value: 'teams', label: t.gameForm.teams },
] as const;

interface GameFormProps {
  /** Modèle à modifier ; `null` pour en créer un. */
  game: CustomGame | null;
  onSaved: (game: CustomGame) => void;
  onDeleted: () => void;
  onCancel: () => void;
}

/** Contenu du panneau de création d'un modèle de jeu. */
export function GameForm({ game, onSaved, onDeleted, onCancel }: GameFormProps) {
  const p = usePalette();
  const [name, setName] = useState(game?.name ?? '');
  const [missingName, setMissingName] = useState(false);
  const [sides, setSides] = useState<GameModel['sides']>(game?.sides ?? 'players');
  const [count, setCount] = useState(game?.count ?? MIN_PLAYERS);
  const [mode, setMode] = useState<GameMode>(game?.mode ?? 'rounds');
  const [step, setStep] = useState(game?.step ?? 1);
  const [countdown, setCountdown] = useState(game?.countdown ?? false);
  const [lowest, setLowest] = useState(game?.lowestWins ?? false);
  const [target, setTarget] = useState(String(game?.target ?? ''));

  const tennis = mode === 'tennis';
  const countsDown = mode === 'rounds' && countdown;

  const save = () => {
    const value = parseInt(target, 10);
    const saved = saveCustomGame({
      id: game?.id,
      name,
      sides,
      count,
      mode,
      step,
      countdown,
      lowestWins: lowest,
      target: Number.isNaN(value) ? null : value,
    });
    if (saved) onSaved(saved);
    else setMissingName(true);
  };

  const confirmDelete = (existing: CustomGame) =>
    Alert.alert(t.gameForm.deleteTitle, t.gameForm.deleteMessage(existing.name), [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: () => {
          deleteCustomGame(existing.id);
          onDeleted();
        },
      },
    ]);

  return (
    <>
      <View>
        <Field
          label={t.gameForm.name}
          placeholder={t.gameForm.placeholder}
          value={name}
          maxLength={MAX_GAME_NAME}
          returnKeyType="done"
          onChangeText={value => {
            setName(value);
            setMissingName(false);
          }}
        />
        {missingName && (
          <Text accessibilityLiveRegion="polite" style={[styles.error, { color: p.danger }]}>
            {t.gameForm.nameRequired}
          </Text>
        )}
      </View>
      <View>
        <FieldLabel>{t.gameForm.mode}</FieldLabel>
        <Segmented options={MODE_OPTIONS} value={mode} onChange={setMode} />
      </View>
      <View>
        <FieldLabel>{t.gameForm.who}</FieldLabel>
        <Segmented options={SIDE_OPTIONS} value={sides} onChange={setSides} />
        {!tennis && (
          <View style={styles.stepper}>
            <IconButton
              icon="minus"
              label={t.gameForm.fewer}
              color={count > MIN_PLAYERS ? p.textStrong : p.border}
              onPress={() => setCount(value => Math.max(value - 1, MIN_PLAYERS))}
            />
            <Text accessibilityLiveRegion="polite" style={[styles.count, { color: p.textStrong }]}>
              {sides === 'teams' ? t.games.teams(count) : t.games.players(count)}
            </Text>
            <IconButton
              icon="plus"
              label={t.gameForm.more}
              color={count < MAX_PLAYERS ? p.textStrong : p.border}
              onPress={() => setCount(value => Math.min(value + 1, MAX_PLAYERS))}
            />
          </View>
        )}
      </View>
      {mode === 'tap' && (
        <View>
          <FieldLabel>{t.counterSettings.step}</FieldLabel>
          <Segmented options={STEP_OPTIONS} value={String(step)} onChange={value => setStep(Number(value))} />
        </View>
      )}
      {mode === 'rounds' && (
        <SwitchRow
          label={t.counterSettings.countdown}
          hint={t.counterSettings.countdownHint}
          value={countdown}
          onChange={setCountdown}
        />
      )}
      {!tennis && !countsDown && (
        <SwitchRow
          label={t.counterSettings.lowestWins}
          hint={t.counterSettings.lowestWinsHint}
          value={lowest}
          onChange={setLowest}
        />
      )}
      {!tennis && (
        <Field
          label={countsDown ? t.counterSettings.start : lowest ? t.counterSettings.limit : t.counterSettings.target}
          value={target}
          placeholder={countsDown ? '501' : t.counterSettings.none}
          keyboardType="number-pad"
          maxLength={6}
          onChangeText={setTarget}
        />
      )}
      <Button label={t.gameForm.save} onPress={save} />
      {game && <Button label={t.gameForm.deleteTitle} icon="trash" variant="ghost" onPress={() => confirmDelete(game)} />}
      <Button label={t.common.cancel} variant="ghost" onPress={onCancel} />
    </>
  );
}

const styles = StyleSheet.create({
  error: { fontSize: 13, fontWeight: '600', marginTop: 6 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 8 },
  count: { fontSize: 17, fontWeight: '700', minWidth: 110, textAlign: 'center' },
});
