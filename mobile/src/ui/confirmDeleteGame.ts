import { Alert } from 'react-native';

import type { CustomGame } from '../core/games';
import { t } from '../i18n';
import { deleteCustomGame } from '../state/customGames';

export function confirmDeleteGame(game: CustomGame, onDeleted: () => void): void {
  Alert.alert(t.gameForm.deleteTitle, t.gameForm.deleteMessage(game.name), [
    { text: t.common.cancel, style: 'cancel' },
    {
      text: t.common.delete,
      style: 'destructive',
      onPress: () => {
        deleteCustomGame(game.id);
        onDeleted();
      },
    },
  ]);
}
