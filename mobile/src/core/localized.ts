/**
 * Textes qui viennent du code partagé avec le site, écrit en français.
 * On les traduit ici, sans modifier ce code.
 */
import { t } from '../i18n';
import type { ThemeText } from '../i18n/fr';
import { parseBackup, type Theme } from './shared';

export function themeText(theme: Theme): ThemeText {
  return t.themes[theme.id] ?? { name: theme.name, mood: theme.mood };
}

/** Message d'erreur du lecteur de sauvegarde, reconnu en lui soumettant les mêmes cas. */
export function backupError(error: string): string {
  const sample = (text: string) => {
    const parsed = parseBackup(text);
    return parsed.ok ? null : parsed.error;
  };
  if (error === sample('')) return t.backup.errorEmpty;
  if (error === sample('{"counters":[],"version":999999}')) return t.backup.errorNewer;
  return t.backup.errorInvalid;
}
