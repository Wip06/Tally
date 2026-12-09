import { TEAM_NAME_MAX_LENGTH, type Team } from '../core/shared';
import { t } from '../i18n';
import { renameTeam, setTeamColor } from '../state/appData';
import { Button } from './Button';
import { ColorPicker } from './ColorPicker';
import { confirmRemoveTeam } from './confirmRemoveTeam';
import { Field, FieldLabel } from './Field';
import { Sheet } from './Sheet';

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
          <FieldLabel>{t.team.color}</FieldLabel>
          <ColorPicker value={team.color} onPick={color => setTeamColor(counterId, team.id, color)} />
          <Button label={t.common.done} onPress={onClose} />
          <Button label={t.confirmDelete.teamTitle} icon="trash" variant="ghost" onPress={() => confirmRemoveTeam(counterId, team, onClose)} />
        </>
      )}
    </Sheet>
  );
}
