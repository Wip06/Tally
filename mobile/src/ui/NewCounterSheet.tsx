import { useState } from 'react';
import { View } from 'react-native';

import type { CounterType } from '../core/shared';
import { createItem } from '../state/appData';
import { Button } from './Button';
import { Field, FieldLabel } from './Field';
import { Segmented } from './Segmented';
import { Sheet } from './Sheet';

const TYPE_OPTIONS = [
  { value: 'score', label: 'Compteur de score' },
  { value: 'timer', label: 'Minuteur' },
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
  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState('');

  const create = () => onCreated(createItem(type, name, minutes));

  return (
    <Sheet visible title="Nouveau" onClose={onClose}>
      <View>
        <FieldLabel>Type</FieldLabel>
        <Segmented options={TYPE_OPTIONS} value={type} onChange={setType} />
      </View>
      <Field
        label="Nom"
        placeholder="Ex : Pétanque"
        value={name}
        maxLength={60}
        returnKeyType="done"
        onChangeText={setName}
        onSubmitEditing={create}
      />
      {type === 'timer' && (
        <Field
          label="Durée (minutes)"
          placeholder="5"
          value={minutes}
          keyboardType="number-pad"
          maxLength={4}
          onChangeText={setMinutes}
        />
      )}
      <Button label="Créer" onPress={create} />
      <Button label="Annuler" variant="ghost" onPress={onClose} />
    </Sheet>
  );
}
