import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { usualPlayers } from '../core/players';
import { TEAM_NAME_MAX_LENGTH, type Team } from '../core/shared';
import { t } from '../i18n';
import { getAppData, renameTeam, setTeamColor } from '../state/appData';
import { Button } from './Button';
import { ColorPicker } from './ColorPicker';
import { confirmRemoveTeam } from './confirmRemoveTeam';
import { Field, FieldLabel } from './Field';
import { Sheet } from './Sheet';
import { usePalette } from './theme';

interface TeamSheetProps {
  counterId: string;
  /** Équipe à modifier ; `null` : panneau fermé. */
  team: Team | null;
  onClose: () => void;
}

export function TeamSheet({ counterId, team, onClose }: TeamSheetProps) {
  return (
    <Sheet visible={team !== null} title={t.common.team} onClose={onClose}>
      {team && (
        <>
          <Field
            label={t.common.name}
            value={team.name}
            maxLength={TEAM_NAME_MAX_LENGTH}
            returnKeyType="done"
            onChangeText={name => renameTeam(counterId, team.id, name)}
          />
          <UsualPlayers key={team.id} counterId={counterId} team={team} />
          <FieldLabel>{t.team.color}</FieldLabel>
          <ColorPicker value={team.color} onPick={color => setTeamColor(counterId, team.id, color)} />
          <Button label={t.common.done} onPress={onClose} />
          <Button label={t.confirmDelete.teamTitle} icon="trash" variant="ghost" onPress={() => confirmRemoveTeam(counterId, team, onClose)} />
        </>
      )}
    </Sheet>
  );
}

/** Noms déjà utilisés ailleurs, à reprendre d'un toucher. */
function UsualPlayers({ counterId, team }: { counterId: string; team: Team }) {
  const p = usePalette();
  // Liste figée à l'ouverture : elle ne doit pas bouger pendant qu'on tape un nom.
  const [names] = useState(() => usualPlayers(getAppData().counters, counterId));
  if (!names.length) return null;
  return (
    <View>
      <FieldLabel>{t.team.usual}</FieldLabel>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.names}>
        {names.map(name => {
          const selected = name === team.name;
          return (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={t.team.pickName(name)}
              onPress={() => renameTeam(counterId, team.id, name)}
              style={({ pressed }) => [styles.name, { backgroundColor: selected ? p.primary : p.bg1 }, pressed && styles.pressed]}
            >
              <Text style={[styles.nameText, { color: selected ? p.primaryContrast : p.text }]}>{name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  names: { gap: 8 },
  name: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 999 },
  nameText: { fontSize: 15, fontWeight: '600' },
  pressed: { opacity: 0.6 },
});
