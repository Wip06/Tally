/** Cible de fléchettes : géométrie, et points d'une fléchette selon l'endroit touché. */

/** Secteurs dans le sens des aiguilles d'une montre, à partir du haut. */
export const SECTORS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5] as const;

/**
 * Rayons, le bord extérieur des doubles valant 1. Sur une vraie cible, les anneaux double et triple
 * font 8 mm sur 170 : ils sont élargis ici pour se toucher du doigt.
 */
export const RINGS = { bull: 0.085, outerBull: 0.18, tripleIn: 0.5, tripleOut: 0.65, doubleIn: 0.84, edge: 1 } as const;

export const DARTS_PER_TURN = 3;

export interface DartHit {
  /** « T20 », « D5 », « 18 », « 25 », « 50 », ou « 0 » hors de la cible. */
  label: string;
  points: number;
  /** Secteur touché (position dans SECTORS) ; `null` au centre et hors de la cible. */
  sector: number | null;
  /** Anneau touché, de l'intérieur vers l'extérieur ; `null` hors de la cible. */
  ring: readonly [number, number] | null;
}

/** `x` et `y` partent du centre, vers la droite et vers le bas. */
export function dartAt(x: number, y: number): DartHit {
  const r = Math.hypot(x, y);
  if (r > RINGS.edge) return { label: '0', points: 0, sector: null, ring: null };
  if (r <= RINGS.bull) return { label: '50', points: 50, sector: null, ring: [0, RINGS.bull] };
  if (r <= RINGS.outerBull) return { label: '25', points: 25, sector: null, ring: [RINGS.bull, RINGS.outerBull] };

  const turn = Math.atan2(x, -y) / (2 * Math.PI);
  const sector = (Math.round(turn * SECTORS.length) + SECTORS.length) % SECTORS.length;
  const value = SECTORS[sector];
  if (r <= RINGS.tripleIn) return { label: String(value), points: value, sector, ring: [RINGS.outerBull, RINGS.tripleIn] };
  if (r <= RINGS.tripleOut) return { label: `T${value}`, points: value * 3, sector, ring: [RINGS.tripleIn, RINGS.tripleOut] };
  if (r <= RINGS.doubleIn) return { label: String(value), points: value, sector, ring: [RINGS.tripleOut, RINGS.doubleIn] };
  return { label: `D${value}`, points: value * 2, sector, ring: [RINGS.doubleIn, RINGS.edge] };
}

/** Tracé SVG d'une part d'anneau, ou de l'anneau entier (`sector` nul), centré sur 0. */
export function ringPath([inner, outer]: readonly [number, number], sector: number | null): string {
  const f = (n: number) => n.toFixed(4);
  if (sector === null) {
    const circle = (r: number) => `M${f(-r)} 0A${f(r)} ${f(r)} 0 1 0 ${f(r)} 0A${f(r)} ${f(r)} 0 1 0 ${f(-r)} 0Z`;
    return inner ? circle(outer) + circle(inner) : circle(outer);
  }
  const at = (r: number, side: number) => {
    const angle = ((sector + side) / SECTORS.length) * 2 * Math.PI;
    return `${f(r * Math.sin(angle))} ${f(-r * Math.cos(angle))}`;
  };
  return `M${at(inner, -0.5)}L${at(outer, -0.5)}A${f(outer)} ${f(outer)} 0 0 1 ${at(outer, 0.5)}L${at(inner, 0.5)}A${f(inner)} ${f(inner)} 0 0 0 ${at(inner, -0.5)}Z`;
}
