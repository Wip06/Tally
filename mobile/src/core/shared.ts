/**
 * Point d'entrée unique vers la logique partagée avec le site (../../../src).
 * Le reste de l'app mobile passe par ici et n'importe jamais ../src directement.
 *
 * Le site enregistre ses données dans `localStorage` : on en fournit une version synchrone
 * adossée à SQLite. Cet import doit rester le premier, avant tout module qui lit le stockage.
 */
import 'expo-sqlite/localStorage/install';

export * from '../../../src/backup';
export * from '../../../src/color';
export * from '../../../src/constants';
export * from '../../../src/scoring';
export * from '../../../src/store';
export * from '../../../src/themes';
export * from '../../../src/types';
