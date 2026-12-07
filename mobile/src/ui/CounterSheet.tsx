import { useState } from 'react';
import { View } from 'react-native';

import { MODE_LABELS } from '../core/history';
import { lowestWins, stepOf, STEPS } from '../core/options';
import { SCORE_MODES, type Counter } from '../core/shared';
import { renameCounter, setLowestWins, setScoreMode, setStep, setTargetScore, setTimerDuration } from '../state/appData';
import { Button } from './Button';
import { Field, FieldLabel } from './Field';
import { Segmented } from './Segmented';
import { Sheet } from './Sheet';
import { SwitchRow } from './SwitchRow';

const MODE_OPTIONS = SCORE_MODES.map(value => ({ value, label: MODE_LABELS[value] }));
const STEP_OPTIONS = STEPS.map(step => ({ value: String(step), label: `+${step}` }));

interface CounterSheetProps {
  counter: Counter;
  visible: boolean;
  onClose: () => void;
  onOpenAppSettings: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function CounterSheet(props: CounterSheetProps) {
  return props.visible ? <CounterSettings {...props} /> : null;
}

/** Monté à chaque ouverture : les brouillons repartent des valeurs enregistrées. */
function CounterSettings({ counter, onClose, onOpenAppSettings, onDuplicate, onDelete }: CounterSheetProps) {
  const timer = counter.type === 'timer';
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
    <Sheet visible title={timer ? 'Réglages du minuteur' : 'Réglages du compteur'} onClose={close}>
      <Field
        label="Nom"
        value={counter.name}
        maxLength={60}
        returnKeyType="done"
        onChangeText={name => renameCounter(counter.id, name)}
      />
      {timer && (
        <Field
          label="Durée (minutes)"
          value={minutes}
          placeholder="5"
          keyboardType="number-pad"
          maxLength={4}
          onChangeText={setMinutes}
        />
      )}
      <View>
        <FieldLabel>{timer ? 'Mode de score des équipes' : 'Mode de score'}</FieldLabel>
        <Segmented options={MODE_OPTIONS} value={counter.mode} onChange={mode => setScoreMode(counter.id, mode)} />
      </View>
      {counter.mode === 'tap' && (
        <View>
          <FieldLabel>Points par toucher</FieldLabel>
          <Segmented options={STEP_OPTIONS} value={String(stepOf(counter))} onChange={step => setStep(counter.id, Number(step))} />
        </View>
      )}
      {!timer && counter.mode !== 'tennis' && (
        <SwitchRow
          label="Le plus petit score gagne"
          hint="Pour les jeux où il faut marquer le moins possible."
          value={lowestWins(counter)}
          onChange={value => setLowestWins(counter.id, value)}
        />
      )}
      {!timer && (
        <Field
          label={lowestWins(counter) ? 'Score limite (fin de partie)' : 'Objectif de score'}
          value={target}
          placeholder="Aucun"
          keyboardType="number-pad"
          maxLength={6}
          onChangeText={setTarget}
        />
      )}
      <Button label="Terminé" onPress={close} />
      <Button
        label="Dupliquer"
        icon="copy"
        variant="secondary"
        onPress={() => {
          commit();
          onDuplicate();
        }}
      />
      <Button
        label="Réglages de l'app…"
        variant="secondary"
        onPress={() => {
          commit();
          onOpenAppSettings();
        }}
      />
      <Button label={timer ? 'Supprimer le minuteur' : 'Supprimer le compteur'} icon="trash" variant="ghost" onPress={onDelete} />
    </Sheet>
  );
}
