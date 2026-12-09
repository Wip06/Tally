/**
 * Mini-police en traits, pour peindre les marques sur les faces en perspective
 * (un texte SVG ne se déformerait pas avec la face). Grille de 4 × 6, y vers le haut.
 */
export type Point = [number, number];

/** Arc d'ellipse, angles en degrés (0 à droite, 90 en haut). */
function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number): Point[] {
  const steps = Math.max(2, Math.ceil(Math.abs(to - from) / 24));
  return Array.from({ length: steps + 1 }, (_, i): Point => {
    const angle = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry];
  });
}

const O: Point[][] = [arc(2, 3, 2, 3, 0, 360)];

const GLYPHS: Record<string, Point[][]> = {
  '0': O,
  '1': [[[0.7, 4.5], [2.4, 6], [2.4, 0]]],
  '2': [[...arc(2, 4.1, 1.9, 1.9, 165, -38), [0, 0], [4, 0]]],
  '3': [[...arc(1.9, 4.5, 1.8, 1.5, 155, -90), ...arc(1.9, 1.6, 2.05, 1.6, 90, -155)]],
  '4': [[[3, 0], [3, 6], [0, 1.9], [4.1, 1.9]]],
  '5': [[[3.6, 6], [0.6, 6], [0.35, 3.3], ...arc(1.9, 1.95, 2.05, 1.95, 130, -150)]],
  '6': [arc(2, 1.9, 1.95, 1.9, 0, 360), arc(3.7, 1.9, 3.65, 4.1, 95, 180)],
  '7': [[[0, 6], [4, 6], [1.3, 0]]],
  '8': [arc(2, 4.5, 1.65, 1.5, 0, 360), arc(2, 1.55, 2, 1.55, 0, 360)],
  '9': [arc(2, 4.1, 1.95, 1.9, 0, 360), arc(0.3, 4.1, 3.65, 4.1, -85, 0)],
  A: [[[0, 0], [2, 6], [4, 0]], [[0.7, 2], [3.3, 2]]],
  E: [[[3.8, 6], [0, 6], [0, 0], [3.8, 0]], [[0, 3.1], [3, 3.1]]],
  F: [[[0, 0], [0, 6], [3.8, 6]], [[0, 3.2], [3, 3.2]]],
  H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]],
  I: [[[2, 0], [2, 6]], [[1, 0], [3, 0]], [[1, 6], [3, 6]]],
  J: [[[1.2, 6], [4, 6]], [[3.2, 6], ...arc(1.7, 1.5, 1.5, 1.5, 0, -170)]],
  K: [[[0, 0], [0, 6]], [[4, 6], [0, 2.4]], [[1.4, 3.65], [4, 0]]],
  N: [[[0, 0], [0, 6], [4, 0], [4, 6]]],
  O,
  P: [[[0, 0], [0, 6], ...arc(2.2, 4.4, 1.8, 1.6, 90, -90), [0, 2.8]]],
  Q: [...O, [[2.4, 1.8], [4.3, -0.3]]],
  S: [[...arc(2, 4.5, 1.85, 1.5, 25, 270), ...arc(2, 1.5, 1.95, 1.5, 90, -155)]],
  T: [[[0, 6], [4, 6]], [[2, 6], [2, 0]]],
  U: [[[0, 6], ...arc(2, 2, 2, 2, 180, 360), [4, 6]]],
  Y: [[[0, 6], [2, 3], [4, 6]], [[2, 3], [2, 0]]],
  '+': [[[2, 0.8], [2, 5.2]], [[-0.2, 3], [4.2, 3]]],
  '−': [[[-0.2, 3], [4.2, 3]]],
};

const GLYPH_WIDTH = 4;
const SPACING = 1.5;

/** Traits d'un texte, centrés sur l'origine, avec sa largeur. */
export function layoutText(text: string, underline = false): { strokes: Point[][]; width: number } {
  const width = text.length * GLYPH_WIDTH + (text.length - 1) * SPACING;
  const strokes = [...text].flatMap((char, i) =>
    (GLYPHS[char] ?? []).map(stroke =>
      stroke.map(([x, y]): Point => [x + i * (GLYPH_WIDTH + SPACING) - width / 2, y - 3]),
    ),
  );
  // Sous le 6 et le 9, pour les distinguer quel que soit le sens.
  if (underline) strokes.push([[-width / 2, -4.4], [width / 2, -4.4]]);
  return { strokes, width };
}

const L = -0.5;
const R = 0.5;

/** Position des points d'un d6, en fraction du demi-côté de la face. */
export const PIPS: Record<number, Point[]> = {
  1: [[0, 0]],
  2: [[L, R], [R, L]],
  3: [[L, R], [0, 0], [R, L]],
  4: [[L, R], [R, R], [L, L], [R, L]],
  5: [[L, R], [R, R], [0, 0], [L, L], [R, L]],
  6: [[L, R], [R, R], [L, 0], [R, 0], [L, L], [R, L]],
};
