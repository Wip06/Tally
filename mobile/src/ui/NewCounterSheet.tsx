import { useState } from 'react';
import { View } from 'react-native';

import { t } from '../i18n';
import type { CounterType } from '../core/shared';
import { createItem } from '../state/appData';
import { Button } from './Button';
import { Field, FieldLabel } from './Field';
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
  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState('');

  const create = () => onCreated(createItem(type, name, minutes));

  return (
    <Sheet visible title={t.newCounter.title} onClose={onClose}>
      <View>
        <FieldLabel>{t.newCounter.type}</FieldLabel>
        <Segmented options={TYPE_OPTIONS} value={type} onChange={setType} />
      </View>
      <Field
        label={t.common.name}
        placeholder={t.newCounter.placeholder}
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
