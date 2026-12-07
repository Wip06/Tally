import { TEAM_NAME_MAX_LENGTH, type Team } from '../core/shared';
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
    <Sheet visible={team !== null} title="Équipe" onClose={onClose}>
      {team && (
        <>
          <Field
            label="Nom"
            value={team.name}
            maxLength={TEAM_NAME_MAX_LENGTH}
            returnKeyType="done"
            onChangeText={name => renameTeam(counterId, team.id, name)}
          />
          <FieldLabel>Couleur</FieldLabel>
          <ColorPicker value={team.color} onPick={color => setTeamColor(counterId, team.id, color)} />
          <Button label="Terminé" onPress={onClose} />
          <Button label="Supprimer l'équipe" icon="trash" variant="ghost" onPress={() => confirmRemoveTeam(counterId, team, onClose)} />
        </>
      )}
    </Sheet>
  );
}
