import { StyleSheet, Text } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '../i18n';
import { undoLastAction } from '../state/appData';
import { useUndo } from '../state/undo';
import { Button } from './Button';
import { RADIUS, usePalette } from './theme';

/** Alerte d'annulation, posée par-dessus la barre d'actions pour ne pas masquer les équipes. */
export function UndoToast({ counterId }: { counterId: string }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const entry = useUndo();
  if (!entry || entry.counterId !== counterId) return null;

  return (
    <Animated.View
      entering={FadeInDown.duration(180)}
      exiting={FadeOutDown.duration(180)}
      accessibilityLiveRegion="polite"
      style={[styles.toast, { bottom: insets.bottom + 8, backgroundColor: p.surface, borderColor: p.border }]}
    >
      <Text style={[styles.message, { color: p.text }]} numberOfLines={1}>
        {entry.message}
      </Text>
      <Button label={t.undo.action} variant="secondary" onPress={undoLastAction} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 8,
    paddingLeft: 16,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)',
  },
  message: { flex: 1, fontSize: 15, fontWeight: '600' },
});
