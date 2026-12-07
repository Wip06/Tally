/** Vibrations de l'app, coupées d'un coup par la préférence. */
import * as Haptics from 'expo-haptics';

import { getPrefs } from '../state/prefs';

const enabled = () => getPrefs().haptics;

export const haptic = {
  point() {
    if (enabled()) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  },
  minus() {
    if (enabled()) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
  },
  key() {
    if (enabled()) void Haptics.selectionAsync();
  },
  land() {
    if (enabled()) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  },
  success() {
    if (enabled()) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  },
};
