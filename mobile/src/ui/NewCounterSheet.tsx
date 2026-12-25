import { useState } from 'react';
import { View } from 'react-native';

import { t } from '../i18n';
import { modelOf, type CustomGame, type GameChoice } from '../core/games';
import type { CounterType } from '../core/shared';
import { createItem, gameName, setTargetScore } from '../state/appData';
import { Button } from './Button';
import { Field, FieldLabel } from './Field';
import { GameForm } from './GameForm';
import { GamePicker } from './GamePicker';
import { Segmented } from './Segmented';
import { Sheet } from './Sheet';

const TYPE_OPTIONS = [
  { value: 'score', label: t.newCounter.scoreCounter },
  { value: 'timer', label: t.common.timer },
] as const;

interface NewCounterSheetProps {
  visible: boolean;
  onClose: () => void;
  onCreated: (counterId: string) => void;
}

export function NewCounterSheet(props: NewCounterSheetProps) {
  return props.visible ? <NewCounterForm {...props} /> : null;
}

function NewCounterForm({ onClose, onCreated }: NewCounterSheetProps) {
  const [type, setType] = useState<CounterType>('score');
  const [game, setGame] = useState<GameChoice>(null);
  /** Modèle ouvert dans le formulaire, à la place de la création. */
  const [form, setForm] = useState<CustomGame | 'new' | null>(null);
  const [target, setTarget] = useState('');
  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState('');

  const model = type === 'score' && game ? modelOf(game) : null;
  const hasTarget = model !== null && model.target !== null;

  const pickGame = (choice: GameChoice) => {
    setGame(choice);
    setTarget(choice ? String(modelOf(choice).target ?? '') : '');
  };
  const create = () => {
    const id = createItem(type, name, minutes, type === 'score' ? game : null);
    if (hasTarget) setTargetScore(id, target);
    onCreated(id);
  };

  if (form) {
    const back = (choice: GameChoice) => {
      pickGame(choice);
      setForm(null);
    };
    return (
      <Sheet visible title={form === 'new' ? t.gameForm.newTitle : t.gameForm.editTitle} onClose={() => setForm(null)}>
        <GameForm
          game={form === 'new' ? null : form}
          onSaved={back}
          onDeleted={() => back(null)}
          onCancel={() => setForm(null)}
        />
      </Sheet>
    );
  }

  return (
    <Sheet visible title={t.newCounter.title} onClose={onClose}>
      <View>
        <FieldLabel>{t.newCounter.type}</FieldLabel>
        <Segmented options={TYPE_OPTIONS} value={type} onChange={setType} />
      </View>
      {type === 'score' && <GamePicker value={game} onChange={pickGame} onCreate={() => setForm('new')} onEdit={setForm} />}
      {type === 'score' && game && typeof game !== 'string' && (
        <Button label={t.gameForm.editTitle} icon="pencil" variant="secondary" onPress={() => setForm(game)} />
      )}
      {hasTarget && (
        <Field
          label={model.countdown ? t.counterSettings.start : model.lowestWins ? t.counterSettings.limit : t.counterSettings.target}
          value={target}
          placeholder={t.counterSettings.none}
          keyboardType="number-pad"
          maxLength={6}
          onChangeText={setTarget}
        />
      )}
      <Field
        label={t.common.name}
        placeholder={type === 'score' && game ? gameName(game) : t.newCounter.placeholder}
        value={name}
        maxLength={60}
        returnKeyType="done"
        onChangeText={setName}
        onSubmitEditing={create}
      />
      {type === 'timer' && (
        <Field
          label={t.common.durationMinutes}
          placeholder="5"
          value={minutes}
          keyboardType="number-pad"
          maxLength={4}
          onChangeText={setMinutes}
        />
      )}
      <Button label={t.newCounter.create} onPress={create} />
      <Button label={t.common.cancel} variant="ghost" onPress={onClose} />
    </Sheet>
  );
}
