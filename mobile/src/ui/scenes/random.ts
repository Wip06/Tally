export interface Size {
  width: number;
  height: number;
}

/** Pseudo-hasard stable : un décor ne doit pas changer d'un affichage à l'autre. */
export function noise(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

export const scatter = (count: number, { width, height }: Size, salt: number) =>
  Array.from({ length: count }, (_, i) => ({
    x: noise(i + salt) * width,
    y: noise(i + salt + 101) * height,
    r: noise(i + salt + 211),
    angle: noise(i + salt + 307) * 360,
  }));

export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** Points fixes pour une texture : leur nombre suit la surface. */
export const speckles = ({ width, height }: Size, seed: number, perPixel: number, min: number, max: number) =>
  Array.from({ length: clamp(Math.round(width * height * perPixel), min, max) }, (_, i) => ({
    x: noise(seed + i * 3) * width,
    y: noise(seed + i * 3 + 1) * height,
    r: noise(seed + i * 3 + 2),
    alpha: noise(seed + i + 200),
  }));

/** Valeur stable tirée d'un texte (un identifiant d'équipe, par exemple). */
export function seedOf(text: string): number {
  let hash = 7;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) % 9973;
  return hash;
}
