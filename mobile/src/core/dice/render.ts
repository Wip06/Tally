/**
 * Projection d'un dé, vu du dessus. `buildModel` prépare la géométrie une fois ; `projectDie` tourne à
 * chaque image, sur le fil d'animation (d'où les directives 'worklet'), et `paintDie` (paint.ts) la
 * dessine avec Skia.
 *
 * Le dé est un maillage de triangles dont chaque sommet porte sa propre couleur, tirée de l'orientation
 * de la surface à cet endroit. La carte graphique fond les couleurs d'un sommet à l'autre : les arrondis
 * sont lisses, sans bandes, avec peu de facettes.
 */
import {
  add,
  chamfer,
  facesOf,
  resultFaces,
  roundSolid,
  scale,
  type Face,
  type Polygon,
  type SolidName,
  type Vec,
} from './geometry';
import { layoutText, PIPS } from './glyphs';
import type { DieKind, Side } from './kinds';

/** Matrice de rotation 3 × 3, ligne par ligne. */
export type Matrix = number[];

/** Point rond posé sur une face : son centre et deux rayons perpendiculaires, dans le plan de la face. */
export interface Pip {
  center: Vec;
  u: Vec;
  v: Vec;
}

/** Marques d'une face. */
export interface FaceMarks {
  strokes: Vec[][];
  pips: Pip[];
  /** Couleur particulière des points (indice dans `DieModel.tints`), -1 pour l'encre du dé. */
  tint: number;
}

/** Facette du maillage : ses sommets (indices dans `DieModel.points`), sa normale et son centre. */
export interface Facet {
  corners: number[];
  normal: Vec;
  center: Vec;
}

export interface DieModel {
  /** Sommets du maillage, et normale de la surface en chacun d'eux. */
  points: Vec[];
  normals: Vec[];
  /** Les faces d'abord (dans l'ordre de `facesOf`), puis les arrondis. */
  facets: Facet[];
  faceCount: number;
  /** Marques de chaque face (même ordre que les premières facettes). */
  marks: FaceMarks[];
  /** Couleurs de la matière, de l'ombre au reflet : [r, g, b, a], entre 0 et 1. */
  palette: number[][];
  tints: string[];
  /** Pour une face qui sort (même ordre que `kind.sides`) : son indice dans `facets`. */
  sideFaces: number[];
  /** Grossissement : à rayon égal, un cube paraît plus petit qu'un d20. */
  zoom: number;
  /** Épaisseur des traits, relative à la taille du dé. */
  stroke: number;
  /**
   * Dés arrondis : sommets du noyau et rayon « gonflé » autour, d'où l'on tire un contour
   * parfaitement lisse quelle que soit la découpe. Vide pour la pièce.
   */
  corners: Vec[];
  bevel: number;
}

/** Finesse de la découpe : « fine » pour un dé posé, « coarse » pendant qu'il roule. */
export type Detail = 'fine' | 'coarse';

type Split = [segments: number, rings: number];

/** Rayon des arrondis (le dé tient dans une sphère de rayon 1) et découpe de ceux-ci. */
const ROUNDING: Record<Exclude<SolidName, 'coin'>, { radius: number; fine: Split; coarse: Split }> = {
  // Aux coins pointus des d4 et d8, une calotte d'un seul tenant laisserait un vide sous le contour courbe.
  tetrahedron: { radius: 0.12, fine: [8, 3], coarse: [4, 3] },
  cube: { radius: 0.23, fine: [8, 4], coarse: [5, 2] },
  octahedron: { radius: 0.13, fine: [6, 2], coarse: [3, 2] },
  trapezohedron: { radius: 0.1, fine: [5, 2], coarse: [3, 1] },
  dodecahedron: { radius: 0.11, fine: [5, 2], coarse: [3, 1] },
  icosahedron: { radius: 0.11, fine: [4, 2], coarse: [3, 1] },
};

const ACE_RED = '#c8102e';
const PIP_RADIUS = 0.19;

function onFace(face: Face, x: number, y: number): Vec {
  return add(face.center, add(scale(face.right, x), scale(face.up, y)));
}

function circle(face: Face, radius: number, segments: number, x = 0, y = 0): Vec[] {
  return Array.from({ length: segments + 1 }, (_, i) => {
    const angle = (i / segments) * Math.PI * 2;
    return onFace(face, x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  });
}

function disc(face: Face, radius: number, x = 0, y = 0): Pip {
  return { center: onFace(face, x, y), u: scale(face.right, radius), v: scale(face.up, radius) };
}

/** `room` : rayon de la partie plate de la face, où tiennent les marques. */
function marks(face: Face, side: Side, kind: DieKind, room: number, tint: (color: string) => number): FaceMarks {
  const coin = kind.solid === 'coin';
  const ace = kind.id === 'd6' && side.pips === 1;
  let pips: Pip[] = [];
  if (side.pips) {
    pips = PIPS[side.pips].map(([px, py]) => disc(face, (ace ? 1.5 : 1) * PIP_RADIUS * room, px * room * 1.08, py * room * 1.08));
  }
  // Le dé de couleurs porte une grosse pastille sur chaque face.
  if (side.color) pips = [disc(face, room * 0.66)];
  // Le liseré d'une pièce.
  const strokes: Vec[][] = coin ? [circle(face, room * 0.8, 36)] : [];
  if (side.text) {
    const ambiguous = kind.sides.length > 6 && (side.text === '6' || side.text === '9');
    const text = layoutText(side.text, ambiguous);
    const unit = Math.min((room * (coin ? 0.85 : 1.1)) / 6, (room * 1.5) / text.width);
    strokes.push(...text.strokes.map(line => line.map(([x, y]) => onFace(face, x * unit, y * unit))));
  }
  return { strokes, pips, tint: side.color ? tint(side.color) : ace ? tint(ACE_RED) : -1 };
}

/** Nombre de couleurs entre l'ombre et le reflet (la carte graphique fond ensuite de l'une à l'autre). */
export const PALETTE_SIZE = 64;
/** Éclairement le plus sombre, et celui auquel la matière garde sa couleur. */
const DARKEST = -0.15;
const NEUTRAL = 0.68;

function paletteOf(body: string): number[][] {
  const value = parseInt(body.slice(1), 16);
  const color = [16, 8, 0].map(shift => ((value >> shift) & 255) / 255);
  return Array.from({ length: PALETTE_SIZE }, (_, i) => {
    const lit = DARKEST + (i / (PALETTE_SIZE - 1)) * (1 - DARKEST);
    // Assombrie vers le noir dans l'ombre, éclaircie vers le blanc dans la lumière.
    const [target, amount] =
      lit < NEUTRAL ? [0, ((NEUTRAL - lit) / (NEUTRAL - DARKEST)) * 0.6] : [1, ((lit - NEUTRAL) / (1 - NEUTRAL)) ** 2 * 0.6];
    return [...color.map(channel => channel * (1 - amount) + target * amount), 1];
  });
}

// Les coins arrondis rognent le dé : on le grossit d'autant.
const ZOOM = { tetrahedron: 1.24, cube: 1.28, octahedron: 1.1, trapezohedron: 1.02, dodecahedron: 1.06, icosahedron: 1.1, coin: 1 };

const models = new Map<string, DieModel>();

export function buildModel(kind: DieKind, detail: Detail = 'fine'): DieModel {
  const key = `${kind.id}:${detail}`;
  let model = models.get(key);
  if (!model) models.set(key, (model = makeModel(kind, detail)));
  return model;
}

function makeModel(kind: DieKind, detail: Detail): DieModel {
  const originals = facesOf(kind.solid);
  const sideFaces = resultFaces(kind.solid);
  let shape: { faces: Polygon[]; bevels: Polygon[] };
  let flat = 0.93;
  let corners: Vec[] = [];
  let bevel = 0;
  if (kind.solid === 'coin') {
    shape = chamfer('coin', 0.07);
  } else {
    const { radius, [detail]: split } = ROUNDING[kind.solid];
    shape = roundSolid(kind.solid, radius, ...split);
    const { normal, center } = originals[0];
    flat = 1 - radius / (normal[0] * center[0] + normal[1] * center[1] + normal[2] * center[2]);
    const vertices = new Map(originals.flatMap(face => face.points).map(p => [p.map(v => v.toFixed(3)).join(), p]));
    corners = [...vertices.values()].map(p => scale(p, flat));
    bevel = radius;
  }
  // Les marques d'un cube très arrondi peuvent mordre un peu sur l'arrondi.
  const reach = kind.solid === 'cube' ? 1.28 : 1.05;

  // Un dé arrondi partage ses sommets entre facettes voisines : une seule couleur en chaque point, donc
  // aucun saut de l'une à l'autre. La pièce garde des facettes nettes, chacune avec ses propres sommets.
  const points: Vec[] = [];
  const normals: Vec[] = [];
  const known = new Map<string, number>();
  const vertex = (p: Vec, n: Vec) => {
    const key = kind.solid === 'coin' ? '' : p.map(v => Math.round(v * 1e5)).join();
    const found = key ? known.get(key) : undefined;
    if (found !== undefined) return found;
    points.push(p);
    normals.push(n);
    if (key) known.set(key, points.length - 1);
    return points.length - 1;
  };
  const facet = (polygon: Polygon): Facet => ({
    corners: polygon.points.map((p, i) => vertex(p, polygon.normals?.[i] ?? polygon.normal)),
    normal: polygon.normal,
    center: polygon.center,
  });

  const tints: string[] = [];
  const tint = (color: string) => {
    if (!tints.includes(color)) tints.push(color);
    return tints.indexOf(color);
  };
  const blank: FaceMarks = { strokes: [], pips: [], tint: -1 };
  const faceMarks = shape.faces.map((_, index) => {
    const side = kind.sides[sideFaces.indexOf(index)] as Side | undefined;
    return side ? marks(originals[index], side, kind, originals[index].inradius * flat * reach, tint) : blank;
  });

  return {
    points,
    normals,
    facets: [...shape.faces, ...shape.bevels].map(facet),
    faceCount: shape.faces.length,
    marks: faceMarks,
    palette: paletteOf(kind.body),
    tints,
    sideFaces,
    zoom: ZOOM[kind.solid],
    stroke: kind.sides.length > 12 ? 0.022 : kind.sides.length > 6 ? 0.03 : 0.04,
    corners,
    bevel,
  };
}

export function multiply(a: Matrix, b: Matrix): Matrix {
  'worklet';
  const out = new Array<number>(9);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      out[row * 3 + col] = a[row * 3] * b[col] + a[row * 3 + 1] * b[3 + col] + a[row * 3 + 2] * b[6 + col];
    }
  }
  return out;
}

/** Rotation d'un angle autour d'un axe unitaire (formule de Rodrigues). */
export function rotation(axis: Vec, angle: number): Matrix {
  'worklet';
  const x = axis[0];
  const y = axis[1];
  const z = axis[2];
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;
  return [
    t * x * x + c, t * x * y - s * z, t * x * z + s * y,
    t * x * y + s * z, t * y * y + c, t * y * z - s * x,
    t * x * z - s * y, t * y * z + s * x, t * z * z + c,
  ];
}

/** Basculement du seul d4 : vu exactement de face, il ne serait qu'un triangle plat. */
const TILTS: Partial<Record<SolidName, [number, number]>> = { tetrahedron: [0.3, -0.26] };

/**
 * Orientation d'un dé posé : la face du résultat `side` est sur le dessus, face à l'observateur,
 * tournée de `yaw` radians sur la table.
 */
export function restingMatrix(kind: DieKind, side: number, yaw = 0): Matrix {
  const face = facesOf(kind.solid)[resultFaces(kind.solid)[side]];
  const [forward, sideways] = TILTS[kind.solid] ?? [0, 0];
  const tilt = multiply(rotation([1, 0, 0], forward), rotation([0, 1, 0], sideways));
  return multiply(multiply(rotation([0, 0, 1], yaw), tilt), [...face.right, ...face.up, ...face.normal]);
}

/** Hauteur de la caméra au-dessus du tapis, en rayons de dé. */
const CAMERA = 7;
/** Hauteur du plan dessiné à l'échelle 1 : à peu près le dessus d'un dé posé. */
const TOP = 0.6;
/** Direction de la lumière : en haut à gauche, devant. */
const LIGHT = [-0.42, 0.55, 0.72];
/** Nombre de directions sondées pour tracer le contour d'un dé arrondi. */
const OUTLINE_STEPS = 48;
/**
 * La matière d'un dé arrondi est dessinée un rien plus grande que lui, pour déborder de son contour :
 * découpée selon celui-ci, elle donne un bord net et courbe même avec peu de facettes.
 */
export const BLEED_OVER = 1.015;

export interface DieView {
  /** Face du résultat, -1 s'il n'y en a pas encore. */
  focus: number;
  /** De 0 à 1 quand le dé se pose : les autres faces s'estompent pour que le résultat saute aux yeux. */
  settle: number;
  /** Position du dé par rapport à l'aplomb de la caméra, en rayons de dé (y vers le haut de l'écran). */
  x: number;
  y: number;
}

/** Marques prêtes à dessiner, en points d'écran. */
export interface MarkFrame {
  /** Traits : x0, y0, x1, y1… */
  lines: number[][];
  /** Points ronds, projetés en ellipses : centre et deux demi-diamètres conjugués (cx, cy, ax, ay, bx, by). */
  dots: number[][];
  /** Points d'une couleur particulière, par indice de `DieModel.tints`. */
  tinted: number[][][];
}

export interface DieFrame {
  /** Un par sommet du maillage, en points d'écran. */
  positions: { x: number; y: number }[];
  /** Couleur de chaque sommet (entrées de `DieModel.palette`). */
  colors: number[][];
  /** Triangles des facettes visibles, trois indices de `positions` chacun. */
  indices: number[];
  /** Contour du dé (x0, y0, x1, y1…), fermé : découpe la matière, et projette l'ombre. */
  outline: number[];
  /** Marques de la face mise en avant (ou de toutes avant le premier lancer), puis des autres. */
  front: MarkFrame;
  aside: MarkFrame;
  asideOpacity: number;
  /** Faces (hors arrondis) visibles. */
  seen: number[];
}

/** Rayon, en points, d'un dé dessiné dans une case de côté `size`. */
export function dieRadius(model: DieModel, size: number): number {
  'worklet';
  return (size / 2 / 1.14) * model.zoom;
}

export function projectDie(model: DieModel, matrix: Matrix, size: number, view: DieView = { focus: -1, settle: 0, x: 0, y: 0 }): DieFrame {
  'worklet';
  const half = size / 2;
  const radius = dieRadius(model, size);

  const turnX = (p: Vec) => matrix[0] * p[0] + matrix[1] * p[1] + matrix[2] * p[2];
  const turnY = (p: Vec) => matrix[3] * p[0] + matrix[4] * p[1] + matrix[5] * p[2];
  const turnZ = (p: Vec) => matrix[6] * p[0] + matrix[7] * p[1] + matrix[8] * p[2];
  // Perspective depuis le centre du tapis : loin de l'aplomb, un dé laisse voir son flanc.
  const screenX = (p: Vec) => half + ((turnX(p) + view.x) * ((CAMERA - TOP) / (CAMERA - turnZ(p))) - view.x) * radius;
  const screenY = (p: Vec) => half - ((turnY(p) + view.y) * ((CAMERA - TOP) / (CAMERA - turnZ(p))) - view.y) * radius;

  // Sommets et leurs couleurs. La pièce, dont les facettes font elles-mêmes le contour, n'est pas grossie.
  const grow = model.corners.length ? BLEED_OVER : 1;
  const last = model.palette.length - 1;
  const positions: { x: number; y: number }[] = [];
  const colors: number[][] = [];
  for (let i = 0; i < model.points.length; i++) {
    const p = model.points[i];
    positions.push({ x: half + (screenX(p) - half) * grow, y: half + (screenY(p) - half) * grow });
    const n = model.normals[i];
    const lit = turnX(n) * LIGHT[0] + turnY(n) * LIGHT[1] + turnZ(n) * LIGHT[2];
    colors.push(model.palette[Math.round(Math.max(0, Math.min(1, (lit - DARKEST) / (1 - DARKEST))) * last)]);
  }

  const marksFrame = (): MarkFrame => {
    const tinted: number[][][] = [];
    for (let i = 0; i < model.tints.length; i++) tinted.push([]);
    return { lines: [], dots: [], tinted };
  };
  const front = marksFrame();
  const aside = marksFrame();
  const indices: number[] = [];
  const seen: number[] = [];
  const scratch: Vec = [0, 0, 0];

  for (let f = 0; f < model.facets.length; f++) {
    const facet = model.facets[f];
    const nx = turnX(facet.normal);
    const ny = turnY(facet.normal);
    const nz = turnZ(facet.normal);
    // Visible si elle regarde du côté de la caméra. Le solide étant convexe, rien d'autre à trier.
    const facing =
      -nx * (turnX(facet.center) + view.x) - ny * (turnY(facet.center) + view.y) + nz * (CAMERA - turnZ(facet.center));
    if (facing <= 0) continue;
    const corners = facet.corners;
    for (let k = 1; k + 1 < corners.length; k++) indices.push(corners[0], corners[k], corners[k + 1]);

    if (f >= model.faceCount) continue;
    seen.push(f);
    const marks = model.marks[f];
    const target = view.focus >= 0 && f !== view.focus ? aside : front;
    for (let i = 0; i < marks.strokes.length; i++) {
      const stroke = marks.strokes[i];
      const line: number[] = [];
      for (let j = 0; j < stroke.length; j++) line.push(screenX(stroke[j]), screenY(stroke[j]));
      target.lines.push(line);
    }
    for (let i = 0; i < marks.pips.length; i++) {
      // Un cercle sur la face devient une ellipse à l'écran : son centre et ses deux rayons projetés.
      const pip = marks.pips[i];
      const cx = screenX(pip.center);
      const cy = screenY(pip.center);
      scratch[0] = pip.center[0] + pip.u[0];
      scratch[1] = pip.center[1] + pip.u[1];
      scratch[2] = pip.center[2] + pip.u[2];
      const ax = screenX(scratch) - cx;
      const ay = screenY(scratch) - cy;
      scratch[0] = pip.center[0] + pip.v[0];
      scratch[1] = pip.center[1] + pip.v[1];
      scratch[2] = pip.center[2] + pip.v[2];
      const dot = [cx, cy, ax, ay, screenX(scratch) - cx, screenY(scratch) - cy];
      if (marks.tint >= 0) target.tinted[marks.tint].push(dot);
      else target.dots.push(dot);
    }
  }

  const outline: number[] = [];
  if (model.corners.length) {
    // Un dé arrondi est l'enveloppe de sphères posées sur les sommets de son noyau : dans chaque
    // direction, son bord est celui de la sphère qui va le plus loin.
    const cornersX: number[] = [];
    const cornersY: number[] = [];
    const reaches: number[] = [];
    for (let i = 0; i < model.corners.length; i++) {
      const p = model.corners[i];
      const depth = (CAMERA - TOP) / (CAMERA - turnZ(p));
      cornersX.push((turnX(p) + view.x) * depth - view.x);
      cornersY.push((turnY(p) + view.y) * depth - view.y);
      reaches.push(model.bevel * depth);
    }
    for (let k = 0; k < OUTLINE_STEPS; k++) {
      const angle = (k / OUTLINE_STEPS) * Math.PI * 2;
      const ux = Math.cos(angle);
      const uy = Math.sin(angle);
      let best = 0;
      let far = -Infinity;
      for (let i = 0; i < cornersX.length; i++) {
        const along = cornersX[i] * ux + cornersY[i] * uy + reaches[i];
        if (along > far) {
          far = along;
          best = i;
        }
      }
      outline.push(half + (cornersX[best] + ux * reaches[best]) * radius, half - (cornersY[best] + uy * reaches[best]) * radius);
    }
  } else {
    // La pièce est convexe : son contour est l'enveloppe convexe de ses sommets (parcours d'Andrew).
    const order: number[] = [];
    for (let i = 0; i < positions.length; i++) order.push(i);
    order.sort((a, b) => positions[a].x - positions[b].x || positions[a].y - positions[b].y);
    const hull: number[] = [];
    const turn = (o: number, a: number, b: number) =>
      (positions[a].x - positions[o].x) * (positions[b].y - positions[o].y) -
      (positions[a].y - positions[o].y) * (positions[b].x - positions[o].x);
    for (let pass = 0; pass < 2; pass++) {
      const start = hull.length;
      for (let k = 0; k < order.length; k++) {
        const i = pass === 0 ? order[k] : order[order.length - 1 - k];
        while (hull.length >= start + 2 && turn(hull[hull.length - 2], hull[hull.length - 1], i) <= 0) hull.pop();
        hull.push(i);
      }
      hull.pop();
    }
    for (let k = 0; k < hull.length; k++) outline.push(positions[hull[k]].x, positions[hull[k]].y);
  }

  return { positions, colors, indices, outline, front, aside, asideOpacity: 1 - 0.62 * view.settle, seen };
}
