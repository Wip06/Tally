/**
 * Projection d'un dé, vu du dessus, en chemins SVG. `buildModel` prépare la géométrie une fois ;
 * `projectDie` tourne à chaque image, sur le fil d'animation (d'où les directives 'worklet').
 *
 * Les polygones visibles sont regroupés par éclairement : un dé se dessine avec le même nombre
 * de chemins qu'il ait 4 ou 20 faces, et le dégradé de ses arrondis reste continu.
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

export interface PolygonModel extends Polygon {
  strokes: Vec[][];
  pips: Vec[][];
  /** Couleur particulière des points (indice dans `DieModel.tints`), -1 pour l'encre du dé. */
  tint: number;
}

export interface DieModel {
  /** Les faces d'abord (dans l'ordre de `facesOf`), puis les arrondis. */
  polygons: PolygonModel[];
  faceCount: number;
  /** Teintes de la matière, de l'ombre au reflet. */
  shades: string[];
  tints: string[];
  /** Pour une face qui sort (même ordre que `kind.sides`) : son indice dans `polygons`. */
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

/**
 * Finesse de la découpe : « fine » pour un dé posé, « coarse » pendant qu'il roule (chaque image
 * coûte moins cher à calculer), « small » quand il roule et qu'il est petit, donc nombreux à l'écran.
 */
export type Detail = 'fine' | 'coarse' | 'small';

type Split = [segments: number, rings: number];

/** Rayon des arrondis (le dé tient dans une sphère de rayon 1) et découpe de ceux-ci. */
const ROUNDING: Record<Exclude<SolidName, 'coin'>, { radius: number; fine: Split; coarse: Split; small?: Split }> = {
  // Aux coins pointus des d4 et d8, une calotte d'un seul tenant laisserait un vide sous le contour courbe.
  tetrahedron: { radius: 0.12, fine: [8, 3], coarse: [4, 3] },
  // Le cube a de larges arrondis : il lui faut bien plus de bandes qu'aux autres pour paraître lisse.
  cube: { radius: 0.23, fine: [10, 4], coarse: [6, 2], small: [4, 2] },
  octahedron: { radius: 0.13, fine: [6, 2], coarse: [3, 2] },
  trapezohedron: { radius: 0.1, fine: [5, 2], coarse: [2, 1] },
  dodecahedron: { radius: 0.11, fine: [5, 2], coarse: [2, 1] },
  icosahedron: { radius: 0.11, fine: [4, 2], coarse: [2, 1] },
};

const ACE_RED = '#c8102e';
const PIP_RADIUS = 0.19;
const PIP_SEGMENTS = 16;

function onFace(face: Face, x: number, y: number): Vec {
  return add(face.center, add(scale(face.right, x), scale(face.up, y)));
}

function circle(face: Face, radius: number, segments: number, x = 0, y = 0): Vec[] {
  return Array.from({ length: segments + 1 }, (_, i) => {
    const angle = (i / segments) * Math.PI * 2;
    return onFace(face, x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  });
}

/** `room` : rayon de la partie plate de la face, où tiennent les marques. */
function marks(face: Face, side: Side, kind: DieKind, room: number, tint: (color: string) => number) {
  const coin = kind.solid === 'coin';
  const ace = kind.id === 'd6' && side.pips === 1;
  let pips: Vec[][] = [];
  if (side.pips) {
    pips = PIPS[side.pips].map(([px, py]) =>
      circle(face, (ace ? 1.5 : 1) * PIP_RADIUS * room, PIP_SEGMENTS, px * room * 1.08, py * room * 1.08),
    );
  }
  // Le dé de couleurs porte une grosse pastille sur chaque face.
  if (side.color) pips = [circle(face, room * 0.66, 28)];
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

/** Nombre de teintes entre l'ombre et le reflet. */
export const SHADE_COUNT = 32;
/** Éclairement le plus sombre, et celui auquel la matière garde sa couleur. */
const DARKEST = -0.15;
const NEUTRAL = 0.68;

function mix(hex: string, target: number, amount: number): string {
  const value = parseInt(hex.slice(1), 16);
  return `#${[16, 8, 0]
    .map(shift => Math.round(((value >> shift) & 255) * (1 - amount) + target * amount))
    .map(channel => channel.toString(16).padStart(2, '0'))
    .join('')}`;
}

function shadesOf(body: string): string[] {
  return Array.from({ length: SHADE_COUNT }, (_, i) => {
    const lit = DARKEST + (i / (SHADE_COUNT - 1)) * (1 - DARKEST);
    return lit < NEUTRAL
      ? mix(body, 0, ((NEUTRAL - lit) / (NEUTRAL - DARKEST)) * 0.6)
      : mix(body, 255, ((lit - NEUTRAL) / (1 - NEUTRAL)) ** 2 * 0.6);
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
    const { radius, fine, coarse, small = coarse } = ROUNDING[kind.solid];
    shape = roundSolid(kind.solid, radius, ...(detail === 'fine' ? fine : detail === 'coarse' ? coarse : small));
    const { normal, center } = originals[0];
    flat = 1 - radius / (normal[0] * center[0] + normal[1] * center[1] + normal[2] * center[2]);
    const vertices = new Map(originals.flatMap(face => face.points).map(p => [p.map(v => v.toFixed(3)).join(), p]));
    corners = [...vertices.values()].map(p => scale(p, flat));
    bevel = radius;
  }
  // Les marques d'un cube très arrondi peuvent mordre un peu sur l'arrondi.
  const reach = kind.solid === 'cube' ? 1.28 : 1.05;

  const tints: string[] = [];
  const tint = (color: string) => {
    if (!tints.includes(color)) tints.push(color);
    return tints.indexOf(color);
  };
  const blank = { strokes: [], pips: [], tint: -1 };
  const faces = shape.faces.map((face, index): PolygonModel => {
    const side = kind.sides[sideFaces.indexOf(index)] as Side | undefined;
    return { ...face, ...(side ? marks(originals[index], side, kind, originals[index].inradius * flat * reach, tint) : blank) };
  });

  return {
    polygons: [...faces, ...shape.bevels.map(bevel => ({ ...bevel, ...blank }))],
    faceCount: faces.length,
    shades: shadesOf(kind.body),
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
const OUTLINE_STEPS = 72;
/**
 * La matière d'un dé arrondi est dessinée un rien plus grande que lui, pour déborder de son contour :
 * découpée selon celui-ci, elle donne un bord net et courbe même avec peu de polygones.
 */
export const BLEED_OVER = 1.015;
/** Chemin qui ne dessine rien. */
export const HIDDEN = 'M0 0';
/** En rendu allégé : une teinte sur `LIGHT_STEP` (les autres restent vides), et le reflet inclus dans l'éclairement. */
export const LIGHT_STEP = 2;
const GLARE = 0.07;

export interface DieView {
  /** Face du résultat, -1 s'il n'y en a pas encore. */
  focus: number;
  /** De 0 à 1 quand le dé se pose : les autres faces s'estompent pour que le résultat saute aux yeux. */
  settle: number;
  /** Position du dé par rapport à l'aplomb de la caméra, en rayons de dé (y vers le haut de l'écran). */
  x: number;
  y: number;
  /** Rendu allégé, pour un dé qui roule parmi d'autres : bien moins de tracés à redessiner. */
  light?: boolean;
}

export interface DieFrame {
  /** Contour du dé : sert de fond, d'ombre et de reflet. */
  silhouette: string;
  /** Un chemin par teinte de la matière. */
  shades: string[];
  /** Marques de la face mise en avant (ou de toutes avant le premier lancer), puis des autres. */
  strokes: string;
  pips: string;
  tints: string[];
  asideStrokes: string;
  asidePips: string;
  asideTints: string[];
  asideOpacity: number;
  /** Faces (hors arrondis) visibles. */
  seen: number[];
}

/** Rayon, en points, d'un dé dessiné dans une case de côté `size`. */
export function dieRadius(model: DieModel, size: number): number {
  'worklet';
  return (size / 2 / 1.14) * model.zoom;
}

/** Image qui ne dessine rien, pour les couches que le rendu allégé laisse de côté. */
export function blankFrame(model: DieModel): DieFrame {
  const tints = model.tints.map(() => HIDDEN);
  return {
    silhouette: HIDDEN,
    shades: model.shades.map(() => HIDDEN),
    strokes: HIDDEN,
    pips: HIDDEN,
    tints,
    asideStrokes: HIDDEN,
    asidePips: HIDDEN,
    asideTints: tints,
    asideOpacity: 1,
    seen: [],
  };
}

export function projectDie(model: DieModel, matrix: Matrix, size: number, view: DieView = { focus: -1, settle: 0, x: 0, y: 0 }): DieFrame {
  'worklet';
  const half = size / 2;
  const radius = dieRadius(model, size);

  const turnX = (p: Vec) => matrix[0] * p[0] + matrix[1] * p[1] + matrix[2] * p[2];
  const turnY = (p: Vec) => matrix[3] * p[0] + matrix[4] * p[1] + matrix[5] * p[2];
  const turnZ = (p: Vec) => matrix[6] * p[0] + matrix[7] * p[1] + matrix[8] * p[2];

  const path = (points: Vec[], close: boolean, grow = 1) => {
    let d = '';
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      // Perspective depuis le centre du tapis : loin de l'aplomb, un dé laisse voir son flanc.
      const depth = (CAMERA - TOP) / (CAMERA - turnZ(p));
      const px = ((turnX(p) + view.x) * depth - view.x) * radius * grow;
      const py = ((turnY(p) + view.y) * depth - view.y) * radius * grow;
      d += (i === 0 ? 'M' : 'L') + (half + px).toFixed(1) + ' ' + (half - py).toFixed(1);
    }
    return close ? d + 'Z' : d;
  };

  const shades: string[] = [];
  for (let i = 0; i < model.shades.length; i++) shades.push('');
  // La pièce, dont les polygones font eux-mêmes le contour, n'est pas découpée.
  const grow = model.corners.length ? BLEED_OVER : 1;
  let strokes = '';
  let asideStrokes = '';
  let pips = '';
  let asidePips = '';
  const tints: string[] = [];
  const asideTints: string[] = [];
  for (let i = 0; i < model.tints.length; i++) {
    tints.push('');
    asideTints.push('');
  }
  const seen: number[] = [];

  for (let f = 0; f < model.polygons.length; f++) {
    const polygon = model.polygons[f];
    const nx = turnX(polygon.normal);
    const ny = turnY(polygon.normal);
    const nz = turnZ(polygon.normal);
    // Visible s'il regarde du côté de la caméra. Le solide étant convexe, rien d'autre à trier.
    const facing =
      -nx * (turnX(polygon.center) + view.x) - ny * (turnY(polygon.center) + view.y) + nz * (CAMERA - turnZ(polygon.center));
    if (facing <= 0) continue;

    let lit = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
    // Sans la couche du reflet, le haut à gauche doit tout de même rester le plus clair.
    // D'après l'orientation, et non la position : deux facettes voisines ne doivent pas zigzaguer.
    if (view.light) lit += GLARE * (ny - nx);
    let level = Math.round(Math.max(0, Math.min(1, (lit - DARKEST) / (1 - DARKEST))) * (SHADE_COUNT - 1));
    if (view.light) level -= level % LIGHT_STEP;
    shades[level] += path(polygon.points, true, grow);

    if (f >= model.faceCount) continue;
    seen.push(f);
    const aside = view.focus >= 0 && f !== view.focus;
    for (let i = 0; i < polygon.strokes.length; i++) {
      const d = path(polygon.strokes[i], false);
      if (aside) asideStrokes += d;
      else strokes += d;
    }
    for (let i = 0; i < polygon.pips.length; i++) {
      const d = path(polygon.pips[i], true);
      if (polygon.tint >= 0) {
        if (aside) asideTints[polygon.tint] += d;
        else tints[polygon.tint] += d;
      } else if (aside) asidePips += d;
      else pips += d;
    }
  }

  let silhouette = '';
  if (model.corners.length) {
    // Un dé arrondi est l'enveloppe de sphères posées sur les sommets de son noyau : dans chaque
    // direction, son bord est celui de la sphère qui va le plus loin.
    const xs: number[] = [];
    const ys: number[] = [];
    const reaches: number[] = [];
    for (let i = 0; i < model.corners.length; i++) {
      const p = model.corners[i];
      const depth = (CAMERA - TOP) / (CAMERA - turnZ(p));
      xs.push((turnX(p) + view.x) * depth - view.x);
      ys.push((turnY(p) + view.y) * depth - view.y);
      reaches.push(model.bevel * depth);
    }
    for (let k = 0; k < OUTLINE_STEPS; k++) {
      const angle = (k / OUTLINE_STEPS) * Math.PI * 2;
      const ux = Math.cos(angle);
      const uy = Math.sin(angle);
      let best = 0;
      let far = -Infinity;
      for (let i = 0; i < xs.length; i++) {
        const along = xs[i] * ux + ys[i] * uy + reaches[i];
        if (along > far) {
          far = along;
          best = i;
        }
      }
      const px = (xs[best] + ux * reaches[best]) * radius;
      const py = (ys[best] + uy * reaches[best]) * radius;
      silhouette += (k === 0 ? 'M' : 'L') + (half + px).toFixed(1) + ' ' + (half - py).toFixed(1);
    }
    silhouette += 'Z';
  } else {
    for (let i = 0; i < shades.length; i++) silhouette += shades[i];
  }
  for (let i = 0; i < shades.length; i++) shades[i] = shades[i] || HIDDEN;
  for (let i = 0; i < tints.length; i++) {
    tints[i] = tints[i] || HIDDEN;
    asideTints[i] = asideTints[i] || HIDDEN;
  }
  return {
    silhouette: silhouette || HIDDEN,
    shades,
    strokes: strokes || HIDDEN,
    pips: pips || HIDDEN,
    tints,
    asideStrokes: asideStrokes || HIDDEN,
    asidePips: asidePips || HIDDEN,
    asideTints,
    asideOpacity: 1 - 0.62 * view.settle,
    seen,
  };
}
