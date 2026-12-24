import { useState } from 'react';
import { View } from 'react-native';

import { t } from '../i18n';
import { GAMES, type GameId } from '../core/games';
import type { CounterType } from '../core/shared';
import { createItem, setTargetScore } from '../state/appData';
import { Button } from './Button';
import { Field, FieldLabel } from './Field';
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
  const [game, setGame] = useState<GameId | null>(null);
  const [target, setTarget] = useState('');
  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState('');

  const model = type === 'score' && game ? GAMES[game] : null;
  const hasTarget = model !== null && model.target !== null;

  const pickGame = (id: GameId | null) => {
    setGame(id);
    setTarget(id ? String(GAMES[id].target ?? '') : '');
  };
  const create = () => {
    const id = createItem(type, name, minutes, type === 'score' ? game : null);
    if (hasTarget) setTargetScore(id, target);
    onCreated(id);
  };

  return (
    <Sheet visible title={t.newCounter.title} onClose={onClose}>
      <View>
        <FieldLabel>{t.newCounter.type}</FieldLabel>
        <Segmented options={TYPE_OPTIONS} value={type} onChange={setType} />
      </View>
      {type === 'score' && <GamePicker value={game} onChange={pickGame} />}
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
        placeholder={type === 'score' && game ? t.games.names[game] : t.newCounter.placeholder}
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
