/**
 * Langue de l'app : français si le téléphone est en français, anglais sinon.
 * Choisie au démarrage (iOS relance l'app quand on change la langue du système).
 */
import { getLocales } from 'expo-localization';

import { en } from './en';
import { fr, type Messages } from './fr';

const device = getLocales()[0];

export const lang: 'fr' | 'en' = device?.languageCode === 'fr' ? 'fr' : 'en';

/** Pour les dates et le tri : la région du téléphone, si elle va avec la langue affichée. */
export const locale: string =
  device?.languageCode === lang && device.languageTag ? device.languageTag : lang === 'fr' ? 'fr-FR' : 'en-US';

export const t: Messages = lang === 'fr' ? fr : en;
