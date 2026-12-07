/**
 * Suit les secousses à partir des mesures de l'accéléromètre (en g ; au repos la norme vaut 1).
 * Il faut deux à-coups rapprochés pour commencer, pour qu'un simple choc sur la table ne lance pas
 * les dés ; la secousse dure ensuite tant que le téléphone reste agité.
 */
export const SHAKE = { start: 1.7, keep: 1.35, hits: 2, windowMs: 600, quietMs: 450 };

export interface ShakeHandlers {
  onStart: () => void;
  onStop: () => void;
}

export function createShakeDetector({ onStart, onStop }: ShakeHandlers, options = SHAKE) {
  let shaking = false;
  let count = 0;
  let windowStart = -Infinity;
  let lastHit = -Infinity;

  return (x: number, y: number, z: number, now: number): void => {
    const force = Math.sqrt(x * x + y * y + z * z);
    if (shaking) {
      if (force >= options.keep) {
        lastHit = now;
      } else if (now - lastHit >= options.quietMs) {
        shaking = false;
        onStop();
      }
      return;
    }
    if (force < options.start) return;
    if (now - windowStart > options.windowMs) {
      windowStart = now;
      count = 0;
    }
    count += 1;
    if (count < options.hits) return;
    count = 0;
    windowStart = -Infinity;
    lastHit = now;
    shaking = true;
    onStart();
  };
}
