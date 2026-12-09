import { Alert } from 'react-native';

import { t } from '../i18n';
import type { Team } from '../core/shared';
import { removeTeam } from '../state/appData';

/** Supprimer une équipe efface son score : on demande confirmation. */
export function confirmRemoveTeam(counterId: string, team: Team, onConfirm?: () => void): void {
  Alert.alert(t.confirmDelete.teamTitle, t.confirmDelete.team(team.name), [
    { text: t.common.cancel, style: 'cancel' },
    {
      text: t.common.delete,
      style: 'destructive',
      onPress: () => {
        onConfirm?.();
        removeTeam(counterId, team.id);
      },
    },
  ]);
}
