import { useFocusEffect } from 'expo-router';
import { Accelerometer } from 'expo-sensors';
import { useCallback, useState } from 'react';

import { createShakeDetector } from '../core/shake';

/**
 * Signale le début et la fin d'une secousse, tant que l'écran est affiché.
 * Renvoie faux si l'appareil n'a pas d'accéléromètre (le simulateur, par exemple).
 */
export function useShake(onStart: () => void, onStop: () => void, enabled: boolean): boolean {
  const [available, setAvailable] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;
      const detect = createShakeDetector({ onStart, onStop });
      let subscription: { remove: () => void } | undefined;
      let cancelled = false;
      void Accelerometer.isAvailableAsync().then(ok => {
        if (cancelled) return;
        setAvailable(ok);
        if (!ok) return;
        Accelerometer.setUpdateInterval(80);
        subscription = Accelerometer.addListener(({ x, y, z }) => detect(x, y, z, Date.now()));
      });
      return () => {
        cancelled = true;
        subscription?.remove();
        // Sans nouvelle mesure, la secousse ne finirait jamais : les dés se posent en partant.
        onStop();
      };
    }, [onStart, onStop, enabled]),
  );

  return available;
}
