import { t } from '../../i18n';
import type { SolidName } from './geometry';

export interface Side {
  /** Nom lu et affiché dans le résultat. */
  name: string;
  /** Marque peinte sur la face (chiffres ou lettres). */
  text?: string;
  /** Points, façon d6. */
  pips?: number;
  /** Valeur additionnée au total ; absente pour les dés sans valeur numérique. */
  value?: number;
  /** Couleur propre à la face (dé de couleurs). */
  color?: string;
}

export interface DieKind {
  id: string;
  /** Libellé court du bouton d'ajout. */
  label: string;
  description: string;
  solid: SolidName;
  /** Couleur de la matière et couleur des marques. */
  body: string;
  ink: string;
  sides: Side[];
}

const IVORY = '#f3ead4';
const DARK_INK = '#2a2233';
const LIGHT_INK = '#fffaf0';
const GOLD_INK = '#ffe09a';

const numbered = (count: number, format: (n: number) => Side = n => ({ name: String(n), text: String(n), value: n })) =>
  Array.from({ length: count }, (_, i) => format(i + 1));

const symbols = (...names: string[]): Side[] => names.map(name => ({ name, text: name }));

// Les faces opposées sont la i-ème et la i-ème en partant de la fin (voir resultFaces).
export const DIE_KINDS = [
  { id: 'd6', label: 'd6', description: t.dice.d6, solid: 'cube', body: IVORY, ink: DARK_INK, sides: numbered(6, n => ({ name: String(n), pips: n, value: n })) },
  { id: 'd4', label: 'd4', description: t.dice.d4, solid: 'tetrahedron', body: '#c4253f', ink: GOLD_INK, sides: numbered(4) },
  { id: 'd8', label: 'd8', description: t.dice.d8, solid: 'octahedron', body: '#e07b12', ink: LIGHT_INK, sides: numbered(8) },
  { id: 'd10', label: 'd10', description: t.dice.d10, solid: 'trapezohedron', body: '#0c8f63', ink: LIGHT_INK, sides: numbered(10) },
  { id: 'd12', label: 'd12', description: t.dice.d12, solid: 'dodecahedron', body: '#2158c4', ink: LIGHT_INK, sides: numbered(12) },
  { id: 'd20', label: 'd20', description: t.dice.d20, solid: 'icosahedron', body: '#7234b8', ink: GOLD_INK, sides: numbered(20) },
  {
    id: 'd100',
    label: 'd%',
    description: t.dice.d100,
    solid: 'trapezohedron',
    body: '#0b7f8f',
    ink: LIGHT_INK,
    sides: numbered(10, n => {
      const tens = n === 1 ? '00' : String((n - 1) * 10);
      return { name: tens, text: tens, value: (n - 1) * 10 };
    }),
  },
  { id: 'd3', label: 'd3', description: t.dice.d3, solid: 'cube', body: '#d1366f', ink: LIGHT_INK, sides: [1, 2, 3, 3, 2, 1].map(n => ({ name: String(n), text: String(n), value: n })) },
  {
    id: 'coin',
    label: t.dice.coinLabel,
    description: t.dice.coin,
    solid: 'coin',
    body: '#dba520',
    ink: '#5a3d05',
    sides: [t.dice.tails, t.dice.heads].map(({ name, mark }) => ({ name, text: mark })),
  },
  {
    id: 'fudge',
    label: '+/−',
    description: t.dice.fudge,
    solid: 'cube',
    body: '#47617f',
    ink: LIGHT_INK,
    sides: [
      { name: '+1', text: '+', value: 1 },
      { name: '+1', text: '+', value: 1 },
      { name: '0', value: 0 },
      { name: '0', value: 0 },
      { name: '−1', text: '−', value: -1 },
      { name: '−1', text: '−', value: -1 },
    ],
  },
  { id: 'poker', label: 'Poker', description: t.dice.poker, solid: 'cube', body: '#a3182c', ink: LIGHT_INK, sides: symbols('9', '10', 'J', 'Q', 'K', 'A') },
  { id: 'yesno', label: t.dice.yesNoLabel, description: t.dice.yesNo, solid: 'cube', body: '#424a7a', ink: GOLD_INK, sides: symbols(t.dice.yes, t.dice.yes, t.dice.yes, t.dice.no, t.dice.no, t.dice.no) },
  {
    id: 'color',
    label: t.dice.colorsLabel,
    description: t.dice.colors,
    solid: 'cube',
    body: IVORY,
    ink: DARK_INK,
    sides: ['#e03131', '#f76707', '#fab005', '#2f9e44', '#1971c2', '#9c36b5'].map((color, i) => ({
      name: t.dice.colorNames[i],
      color,
    })),
  },
] as const satisfies readonly DieKind[];

export type DieKindId = (typeof DIE_KINDS)[number]['id'];

export function isDieKindId(value: unknown): value is DieKindId {
  return DIE_KINDS.some(kind => kind.id === value);
}

export function getDieKind(id: DieKindId): DieKind {
  return DIE_KINDS.find(kind => kind.id === id) ?? DIE_KINDS[0];
}

/** Total des dés qui ont une valeur (`null` s'il n'y en a aucun) et détail de chaque résultat. */
export function summarize(dice: readonly { kind: DieKindId; side: number }[]): { total: number | null; parts: string[] } {
  const sides = dice.map(die => getDieKind(die.kind).sides[die.side]);
  const values = sides.flatMap(side => (side.value === undefined ? [] : [side.value]));
  return {
    total: values.length ? values.reduce((sum, v) => sum + v, 0) : null,
    parts: sides.map(side => side.name),
  };
}
