/**
 * Disposition des équipes sur l'écran de partie. Les positions suivent l'ordre de création
 * et ne bougent jamais pendant la partie : on tape sans avoir à regarder.
 * - 1 ou 2 équipes : zones l'une au-dessus de l'autre
 * - 3 ou 4 : grille de deux colonnes
 * - au-delà : liste défilante
 */
export type BoardLayout<T> = { kind: 'tiles'; rows: T[][] } | { kind: 'list'; items: T[] };

export const MAX_TILES = 4;

export function boardLayout<T>(items: readonly T[]): BoardLayout<T> {
  if (items.length > MAX_TILES) return { kind: 'list', items: [...items] };
  if (items.length <= 2) return { kind: 'tiles', rows: items.map(item => [item]) };
  return { kind: 'tiles', rows: [items.slice(0, 2), items.slice(2)] };
}
