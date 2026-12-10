/** Les quatre couleurs des cartes, dessinées dans un carré de 100 centré sur l'origine. */
export type Suit = 'spade' | 'heart' | 'diamond' | 'club';

export const SUITS: readonly Suit[] = ['spade', 'heart', 'club', 'diamond'];

// Un cercle en un seul tracé, toujours dans le même sens : les formes qui se chevauchent s'additionnent.
const disc = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

export const SUIT_PATHS: Record<Suit, string> = {
  heart: 'M0 46C-10 34 -50 8 -50 -18C-50 -42 -18 -52 0 -28C18 -52 50 -42 50 -18C50 8 10 34 0 46Z',
  diamond: 'M0 -50L34 0L0 50L-34 0Z',
  spade: 'M0 -48C-10 -36 -50 -12 -50 12C-50 34 -20 40 -6 24L-14 48H14L6 24C20 40 50 34 50 12C50 -12 10 -36 0 -48Z',
  club: `${disc(0, -24, 22)}${disc(-24, 10, 22)}${disc(24, 10, 22)}M-6 8L-14 48H14L6 8Z`,
};

export const isRed = (suit: Suit) => suit === 'heart' || suit === 'diamond';

/** Transformation qui place un symbole en (x, y), à la taille voulue. */
export const placeSuit = (x: number, y: number, size: number, rotate = 0) =>
  `translate(${x} ${y}) rotate(${rotate}) scale(${size / 100})`;
