import { useState } from 'react';
import { View } from 'react-native';

import { MODE_LABELS } from '../core/history';
import { lowestWins, stepOf, STEPS } from '../core/options';
import { GAME_MODES, gameModeOf, type RoundOptions } from '../core/rounds';
import { type Counter } from '../core/shared';
import { t } from '../i18n';
import { addTeam, renameCounter, setCountdown, setLowestWins, setScoreMode, setStep, setTargetScore, setTimerDuration } from '../state/appData';
import { Button } from './Button';
import { Field, FieldLabel } from './Field';
import { Segmented } from './Segmented';
import { Sheet } from './Sheet';
import { SwitchRow } from './SwitchRow';

const MODE_OPTIONS = GAME_MODES.map(value => ({ value, label: MODE_LABELS[value] }));
const DEFAULT_COUNTDOWN = 501;
const STEP_OPTIONS = STEPS.map(step => ({ value: String(step), label: `+${step}` }));

interface CounterSheetProps {
  counter: Counter;
  visible: boolean;
  onClose: () => void;
  onOpenAppSettings: () => void;
  /** Absent tant qu'il n'y a pas de résultat à partager. */
  onShare?: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function CounterSheet(props: CounterSheetProps) {
  return props.visible ? <CounterSettings {...props} /> : null;
}

/** Monté à chaque ouverture : les brouillons repartent des valeurs enregistrées. */
function CounterSettings({ counter, onClose, onOpenAppSettings, onShare, onDuplicate, onDelete }: CounterSheetProps) {
  const timer = counter.type === 'timer';
  const mode = gameModeOf(counter);
  const countdown = mode === 'rounds' && (counter as Counter & RoundOptions).countdown === true;
  const [target, setTarget] = useState(counter.type === 'score' ? String(counter.targetScore ?? '') : '');
  const [minutes, setMinutes] = useState(counter.type === 'timer' ? String(counter.durationMinutes) : '');

  // Objectif et durée sont enregistrés à la fermeture, pas à chaque chiffre tapé.
  const commit = () => {
    if (timer) setTimerDuration(counter.id, minutes);
    else setTargetScore(counter.id, target);
  };
  const close = () => {
    commit();
    onClose();
  };

  return (
    <Sheet visible title={timer ? t.counterSettings.timerTitle : t.counterSettings.counterTitle} onClose={close}>
      <Field
        label={t.common.name}
        value={counter.name}
        maxLength={60}
        returnKeyType="done"
        onChangeText={name => renameCounter(counter.id, name)}
      />
      {timer && (
        <Field
          label={t.common.durationMinutes}
          value={minutes}
          placeholder="5"
          keyboardType="number-pad"
          maxLength={4}
          onChangeText={setMinutes}
        />
      )}
      <View>
        <FieldLabel>{timer ? t.counterSettings.teamMode : t.counterSettings.mode}</FieldLabel>
        <Segmented
          // La feuille de manches demande toute la hauteur : un minuteur n'en a pas.
          options={timer ? MODE_OPTIONS.filter(option => option.value !== 'rounds') : MODE_OPTIONS}
          value={mode}
          onChange={value => setScoreMode(counter.id, value)}
        />
      </View>
      {counter.mode === 'tap' && (
        <View>
          <FieldLabel>{t.counterSettings.step}</FieldLabel>
          <Segmented options={STEP_OPTIONS} value={String(stepOf(counter))} onChange={step => setStep(counter.id, Number(step))} />
        </View>
      )}
      {mode === 'rounds' && (
        <SwitchRow
          label={t.counterSettings.countdown}
          hint={t.counterSettings.countdownHint}
          value={countdown}
          onChange={value => {
            // Un décompte a besoin d'un départ : 501, comme aux fléchettes, tant qu'on n'en choisit pas un autre.
            const start = target.trim() || (value ? String(DEFAULT_COUNTDOWN) : '');
            setTarget(start);
            setTargetScore(counter.id, start);
            setCountdown(counter.id, value);
          }}
        />
      )}
      {!timer && !countdown && counter.mode !== 'tennis' && (
        <SwitchRow
          label={t.counterSettings.lowestWins}
          hint={t.counterSettings.lowestWinsHint}
          value={lowestWins(counter)}
          onChange={value => setLowestWins(counter.id, value)}
        />
      )}
      {!timer && (
        <Field
          label={countdown ? t.counterSettings.start : lowestWins(counter) ? t.counterSettings.limit : t.counterSettings.target}
          value={target}
          placeholder={t.counterSettings.none}
          keyboardType="number-pad"
          maxLength={6}
          onChangeText={setTarget}
        />
      )}
      <Button label={t.common.done} onPress={close} />
      {mode === 'rounds' && (
        <Button label={t.counterSettings.addTeam} icon="plus" variant="secondary" onPress={() => addTeam(counter.id)} />
      )}
      {onShare && (
        <Button
          label={t.share.title}
          icon="share"
          variant="secondary"
          onPress={() => {
            commit();
            onShare();
          }}
        />
      )}
      <Button
        label={t.counterSettings.duplicate}
        icon="copy"
        variant="secondary"
        onPress={() => {
          commit();
          onDuplicate();
        }}
      />
      <Button
        label={t.counterSettings.appSettings}
        variant="secondary"
        onPress={() => {
          commit();
          onOpenAppSettings();
        }}
      />
      <Button label={timer ? t.confirmDelete.timerTitle : t.confirmDelete.counterTitle} icon="trash" variant="ghost" onPress={onDelete} />
    </Sheet>
  );
}
