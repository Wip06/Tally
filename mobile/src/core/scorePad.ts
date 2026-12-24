// Clavier du mode « Libre » : construit une saisie que parseScoreInput (partagé avec le site) interprète.
import { parseScoreInput, type Operator } from './shared';

export type PadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | Operator | 'erase' | 'clear';

const MAX_DIGITS = 6;

function isOperator(key: string): key is Operator {
  return key === '+' || key === '-' || key === '*';
}

export function pressKey(input: string, key: PadKey): string {
  if (key === 'clear') return '';
  if (key === 'erase') return input.slice(0, -1);

  if (isOperator(key)) {
    // Un opérateur en fin de saisie se remplace ; une seule opération à la fois.
    const base = input.replace(/[+\-*]$/, '');
    return /\d[+\-*]\d/.test(base) || /^[+\-*]/.test(base) ? input : base + key;
  }

  const currentNumber = /\d*$/.exec(input)?.[0] ?? '';
  return currentNumber.length >= MAX_DIGITS ? input : input + key;
}

/** Touche ± d'une manche : change le signe de la saisie, ou du résultat d'un calcul en cours. */
export function toggleSign(input: string): string {
  if (/^-\d*$/.test(input)) return input.slice(1);
  if (/^\d*$/.test(input)) return `-${input}`;
  const value = previewScore(input, 0);
  return value ? String(-value) : '';
}

/** Score qu'on obtiendrait en validant : une saisie vide ou un opérateur seul ne change rien. */
export function previewScore(input: string, current: number): number {
  const complete = input.replace(/[+\-*]$/, '');
  return complete ? parseScoreInput(complete, current) : current;
}

/** Écriture affichée : × et − typographiques. */
export function formatPadInput(input: string): string {
  return input.replace(/\*/g, ' × ').replace(/\+/g, ' + ').replace(/-/g, ' − ').trim();
}
