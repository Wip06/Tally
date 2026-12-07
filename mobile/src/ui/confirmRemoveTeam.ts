import { Alert } from 'react-native';

import type { Team } from '../core/shared';
import { removeTeam } from '../state/appData';

/** Supprimer une équipe efface son score : on demande confirmation. */
export function confirmRemoveTeam(counterId: string, team: Team, onConfirm?: () => void): void {
  Alert.alert("Supprimer l'équipe", `Supprimer l'équipe "${team.name}" ?`, [
    { text: 'Annuler', style: 'cancel' },
    {
      text: 'Supprimer',
      style: 'destructive',
      onPress: () => {
        onConfirm?.();
        removeTeam(counterId, team.id);
      },
    },
  ]);
}
