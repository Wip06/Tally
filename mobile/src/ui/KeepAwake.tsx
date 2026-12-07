import { useKeepAwake } from 'expo-keep-awake';

import { usePrefs } from '../state/prefs';

function Lock() {
  // Sans étiquette : chaque écran a son propre verrou, que la fermeture d'un autre ne lève pas.
  useKeepAwake();
  return null;
}

/** Empêche la mise en veille tant que l'écran qui le contient est monté. */
export function KeepAwake() {
  return usePrefs().keepAwake ? <Lock /> : null;
}
