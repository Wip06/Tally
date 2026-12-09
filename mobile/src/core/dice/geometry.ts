/**
 * Géométrie des dés. Chaque solide est décrit par ses seuls sommets : les faces sont retrouvées
 * en calculant l'enveloppe convexe, puis munies d'un repère (droite, haut, normale).
 */
export type Vec = [number, number, number];

export type SolidName = 'tetrahedron' | 'cube' | 'octahedron' | 'trapezohedron' | 'dodecahedron' | 'icosahedron' | 'coin';

export interface Face {
  /** Sommets dans l'ordre, sens direct vu de l'extérieur. */
  points: Vec[];
  center: Vec;
  normal: Vec;
  up: Vec;
  right: Vec;
  /** Plus petite distance du centre à une arête : la place disponible pour la marque. */
  inradius: number;
}

export const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const length = (a: Vec): number => Math.sqrt(dot(a, a));
export const normalize = (a: Vec): Vec => scale(a, 1 / length(a));

const PHI = (1 + Math.sqrt(5)) / 2;
const SIGNS = [-1, 1];

function vertices(name: SolidName): Vec[] {
  const points: Vec[] = [];
  switch (name) {
    case 'tetrahedron':
      return [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
    case 'cube':
      for (const x of SIGNS) for (const y of SIGNS) for (const z of SIGNS) points.push([x, y, z]);
      return points;
    case 'octahedron':
      for (const s of SIGNS) points.push([s, 0, 0], [0, s, 0], [0, 0, s]);
      return points;
    case 'trapezohedron': {
      // Dé à 10 faces : deux sommets opposés et un équateur en zigzag, réglés pour des faces planes.
      const ring = 0.105;
      const cos36 = Math.cos(Math.PI / 5);
      const apex = (ring * (1 + cos36)) / (1 - cos36);
      points.push([0, 0, apex], [0, 0, -apex]);
      for (let i = 0; i < 10; i++) {
        const angle = (i * Math.PI) / 5;
        points.push([Math.cos(angle), Math.sin(angle), i % 2 === 0 ? ring : -ring]);
      }
      return points;
    }
    case 'dodecahedron':
      for (const x of SIGNS) for (const y of SIGNS) for (const z of SIGNS) points.push([x, y, z]);
      for (const a of SIGNS) {
        for (const b of SIGNS) {
          points.push([0, a / PHI, b * PHI], [a / PHI, b * PHI, 0], [a * PHI, 0, b / PHI]);
        }
      }
      return points;
    case 'icosahedron':
      for (const a of SIGNS) for (const b of SIGNS) points.push([0, a, b * PHI], [a, b * PHI, 0], [a * PHI, 0, b]);
      return points;
    case 'coin':
      for (let i = 0; i < 28; i++) {
        const angle = (i * Math.PI) / 14;
        for (const side of SIGNS) points.push([Math.cos(angle), Math.sin(angle), side * 0.14]);
      }
      return points;
  }
}

const EPSILON = 1e-6;

/** Vers quoi pointe le « haut » de la marque sur une face. */
function upTarget(name: SolidName, points: Vec[]): Vec {
  // Carré : le milieu d'une arête, pour que la face soit droite et non posée sur la pointe.
  if (name === 'cube') return scale(add(points[0], points[1]), 0.5);
  // Dé à 10 faces : le sommet pointu.
  if (name === 'trapezohedron') return points.reduce((best, p) => (Math.abs(p[2]) > Math.abs(best[2]) ? p : best));
  return points[0];
}

function buildFace(name: SolidName, points: Vec[], normal: Vec): Face {
  const center = scale(points.reduce(add, [0, 0, 0]), 1 / points.length);
  const a = normalize(sub(points[0], center));
  const b = cross(normal, a);
  const angle = (p: Vec) => Math.atan2(dot(sub(p, center), b), dot(sub(p, center), a));
  const ordered = [...points].sort((p, q) => angle(p) - angle(q));

  const towards = sub(upTarget(name, ordered), center);
  const up = normalize(sub(towards, scale(normal, dot(towards, normal))));
  const inradius = Math.min(
    ...ordered.map((p, i) => {
      const edge = sub(ordered[(i + 1) % ordered.length], p);
      return length(cross(sub(center, p), edge)) / length(edge);
    }),
  );
  return { points: ordered, center, normal, up, right: cross(up, normal), inradius };
}

const cache = new Map<SolidName, Face[]>();

/** Faces d'un solide inscrit dans une sphère de rayon 1. */
export function facesOf(name: SolidName): Face[] {
  const cached = cache.get(name);
  if (cached) return cached;

  const raw = vertices(name);
  const radius = Math.max(...raw.map(length));
  const points = raw.map(p => scale(p, 1 / radius));
  const faces = new Map<string, Face>();

  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      for (let k = j + 1; k < points.length; k++) {
        const raised = cross(sub(points[j], points[i]), sub(points[k], points[i]));
        if (length(raised) < EPSILON) continue;
        let normal = normalize(raised);
        // Tourne la normale vers l'extérieur : le centre du solide est à l'origine.
        if (dot(normal, points[i]) < 0) normal = scale(normal, -1);
        const offset = dot(normal, points[i]);
        if (points.some(p => dot(normal, p) - offset > 1e-4)) continue;
        const key = normal.map(v => Math.round(v * 1000)).join(',');
        if (faces.has(key)) continue;
        faces.set(key, buildFace(name, points.filter(p => Math.abs(dot(normal, p) - offset) < 1e-4), normal));
      }
    }
  }

  const result = [...faces.values()];
  cache.set(name, result);
  return result;
}

/**
 * Indices des faces qui peuvent sortir, rangés pour que la i-ème et la i-ème en partant de la fin
 * soient opposées : en numérotant dans cet ordre, deux faces opposées ont la même somme, comme sur un vrai dé.
 */
export function resultFaces(name: SolidName): number[] {
  const faces = facesOf(name);
  // Une pièce ne tombe pas sur la tranche : seules les deux faces rondes comptent.
  const candidates = faces
    .map((_, i) => i)
    .filter(i => name !== 'coin' || faces[i].points.length > 4);

  const first: number[] = [];
  const last: number[] = [];
  const used = new Set<number>();
  for (const i of candidates) {
    if (used.has(i)) continue;
    used.add(i);
    first.push(i);
    const opposite = candidates.find(j => !used.has(j) && dot(faces[i].normal, faces[j].normal) < -0.999);
    if (opposite !== undefined) {
      used.add(opposite);
      last.unshift(opposite);
    }
  }
  return [...first, ...last];
}

export interface Polygon {
  points: Vec[];
  center: Vec;
  normal: Vec;
  /** Normale de la surface en chaque sommet, pour un solide arrondi (lissage des couleurs). */
  normals?: Vec[];
}

const centroid = (points: Vec[]): Vec => scale(points.reduce(add, [0, 0, 0]), 1 / points.length);
const keyOf = (v: Vec): string => v.map(x => Math.round(x * 1000)).join(',');

/** Normale d'un polygone presque plan (méthode de Newell), tournée vers l'extérieur. */
function outwardNormal(points: Vec[]): Vec {
  const sum = points.reduce<Vec>((total, p, i) => add(total, cross(p, points[(i + 1) % points.length])), [0, 0, 0]);
  const normal = normalize(sum);
  return dot(normal, centroid(points)) < 0 ? scale(normal, -1) : normal;
}

/** Polygone parcouru dans le sens direct vu de l'extérieur. */
function polygon(points: Vec[], normal = outwardNormal(points), normals?: Vec[]): Polygon {
  const turn = points.reduce<Vec>((total, p, i) => add(total, cross(p, points[(i + 1) % points.length])), [0, 0, 0]);
  const flip = dot(turn, normal) < 0;
  const shape: Polygon = { points: flip ? [...points].reverse() : points, center: centroid(points), normal };
  if (normals) shape.normals = flip ? [...normals].reverse() : normals;
  return shape;
}

/** Trie des points ou des directions en tournant autour de `axis`. */
function around(items: Vec[], axis: Vec): Vec[] {
  const middle = centroid(items);
  const a = normalize(sub(items[0], middle));
  const b = cross(axis, a);
  const angle = (p: Vec) => Math.atan2(dot(sub(p, middle), b), dot(sub(p, middle), a));
  return [...items].sort((p, q) => angle(p) - angle(q));
}

/** Direction intermédiaire entre deux directions unitaires. */
function slerp(a: Vec, b: Vec, t: number): Vec {
  const angle = Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
  if (angle < 1e-6) return a;
  return add(scale(a, Math.sin((1 - t) * angle) / Math.sin(angle)), scale(b, Math.sin(t * angle) / Math.sin(angle)));
}

/**
 * Arrondit un dé dont toutes les faces sont à la même distance du centre : un noyau plus petit
 * « gonflé » d'une sphère de rayon `radius`. Les faces restent dans leur plan, les arêtes
 * deviennent des cylindres découpés en `segments` bandes et les coins des calottes de `rings`
 * anneaux. Les coins du cube, très visibles, sont plutôt découpés en une grille régulière de
 * `segments` rangées. `faces` garde l'ordre de `facesOf`.
 */
export function roundSolid(
  name: SolidName,
  radius: number,
  segments: number,
  rings: number,
): { faces: Polygon[]; bevels: Polygon[] } {
  const originals = facesOf(name);
  const core = 1 - radius / dot(originals[0].normal, originals[0].center);
  const surface = (vertex: Vec, direction: Vec) => add(scale(vertex, core), scale(direction, radius));

  const edges = new Map<string, { ends: [Vec, Vec]; normals: Vec[] }>();
  const corners = new Map<string, { vertex: Vec; normals: Vec[] }>();
  const faces = originals.map(face => {
    face.points.forEach((vertex, i) => {
      const next = face.points[(i + 1) % face.points.length];
      const from = keyOf(vertex);
      const to = keyOf(next);
      const key = from < to ? `${from}|${to}` : `${to}|${from}`;
      const edge = edges.get(key) ?? { ends: [vertex, next], normals: [] };
      edge.normals.push(face.normal);
      edges.set(key, edge);
      const corner = corners.get(from) ?? { vertex, normals: [] };
      corner.normals.push(face.normal);
      corners.set(from, corner);
    });
    return polygon(
      face.points.map(v => surface(v, face.normal)),
      face.normal,
      face.points.map(() => face.normal),
    );
  });

  // Sur la surface arrondie, la normale en un point est la direction qui l'a produit (`surface`).
  const bevels: Polygon[] = [];
  for (const { ends: [a, b], normals: [n, m] } of edges.values()) {
    for (let k = 0; k < segments; k++) {
      const from = slerp(n, m, k / segments);
      const to = slerp(n, m, (k + 1) / segments);
      bevels.push(
        polygon([surface(a, from), surface(b, from), surface(b, to), surface(a, to)], slerp(n, m, (k + 0.5) / segments), [
          from,
          from,
          to,
          to,
        ]),
      );
    }
  }

  for (const { vertex, normals } of corners.values()) {
    const axis = normalize(normals.reduce(add, [0, 0, 0]));
    const ordered = around(normals, axis);
    // Le tour du coin suit les arcs des arêtes voisines, pour se raccorder sans fente.
    const rim = ordered.flatMap((n, i) =>
      Array.from({ length: segments }, (_, k) => slerp(n, ordered[(i + 1) % ordered.length], k / segments)),
    );
    const patch = (directions: Vec[]) =>
      bevels.push(polygon(directions.map(d => surface(vertex, d)), normalize(directions.reduce(add, [0, 0, 0])), directions));
    if (name === 'cube') {
      // Des morceaux de même taille, qui se raccordent aux bandes des trois arêtes. Un gros polygone
      // central, d'une seule teinte, dessinait une étoile au milieu du coin.
      const [a, b, c] = ordered;
      const row = (i: number) => {
        const left = slerp(a, b, i / segments);
        const right = slerp(a, c, i / segments);
        return Array.from({ length: i + 1 }, (_, j) => (i === 0 ? a : slerp(left, right, j / i)));
      };
      let above = row(0);
      for (let i = 1; i <= segments; i++) {
        const below = row(i);
        for (let j = 0; j < i; j++) {
          patch(j < i - 1 ? [above[j], below[j], below[j + 1], above[j + 1]] : [above[j], below[j], below[j + 1]]);
        }
        above = below;
      }
      continue;
    }
    // Du sommet de la calotte jusqu'à son tour.
    const ring = (k: number) => rim.map(direction => slerp(axis, direction, k / rings));
    let inner = ring(1);
    patch(inner);
    for (let k = 2; k <= rings; k++) {
      const outer = ring(k);
      outer.forEach((direction, i) => {
        const next = (i + 1) % rim.length;
        patch([inner[i], direction, outer[next], inner[next]]);
      });
      inner = outer;
    }
  }
  return { faces, bevels };
}

/**
 * Chanfrein plat, pour la pièce : chaque face rétrécit de la fraction `inset` vers son centre, et des biseaux
 * comblent les arêtes et les coins. `faces` garde l'ordre de `facesOf`.
 */
export function chamfer(name: SolidName, inset: number): { faces: Polygon[]; bevels: Polygon[] } {
  const originals = facesOf(name);
  const edges = new Map<string, Vec[]>();
  const corners = new Map<string, { vertex: Vec; points: Vec[] }>();

  const faces = originals.map(face => {
    const shrunk = face.points.map(p => add(face.center, scale(sub(p, face.center), 1 - inset)));
    face.points.forEach((vertex, i) => {
      const next = (i + 1) % face.points.length;
      const from = keyOf(vertex);
      const to = keyOf(face.points[next]);
      // Les deux faces d'une arête la parcourent en sens opposés : leurs points se suivent autour du biseau.
      const edge = from < to ? `${from}|${to}` : `${to}|${from}`;
      edges.set(edge, [...(edges.get(edge) ?? []), shrunk[next], shrunk[i]]);
      const corner = corners.get(from) ?? { vertex, points: [] };
      corner.points.push(shrunk[i]);
      corners.set(from, corner);
    });
    return { points: shrunk, center: face.center, normal: face.normal };
  });
  if (inset <= 0) return { faces, bevels: [] };

  const bevels = [...edges.values()].map(points => polygon(points));
  for (const { vertex, points } of corners.values()) bevels.push(polygon(around(points, normalize(vertex))));
  return { faces, bevels };
}
