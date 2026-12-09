/**
 * Dessin d'un dé avec Skia, à partir d'une image calculée par `projectDie`. Tourne sur le fil
 * d'animation ; la carte graphique fait le reste.
 */
import {
  BlendMode,
  BlurStyle,
  ClipOp,
  PaintStyle,
  Skia,
  StrokeCap,
  StrokeJoin,
  TileMode,
  vec,
  VertexMode,
  type SkCanvas,
  type SkColor,
  type SkPath,
  type SkPathBuilder,
} from '@shopify/react-native-skia';

import type { DieFrame, MarkFrame } from './render';

/** Ce qui ne change pas d'une image à l'autre. */
export interface DieLook {
  /** Côté de la case du dé, et marge du dessin en haut à gauche de celle-ci. */
  size: number;
  lead: number;
  ink: string;
  /** Couleur du liseré décalé qui donne aux marques l'air d'être gravées. */
  groove: string;
  tints: string[];
  /** Épaisseur des traits, en points. */
  stroke: number;
  /** Reflet : centre et rayon, en points. */
  gloss: { x: number; y: number; r: number };
}

/** Ce qui change avec la hauteur du dé au-dessus du tapis. */
export interface DieLift {
  /** Grossissement du dé (vu d'en haut, il approche de l'œil). */
  scale: number;
  /** Ombre portée : décalage et flou, en points, et opacité. Elle s'écarte et s'adoucit en l'air. */
  dx: number;
  dy: number;
  blur: number;
  shade: number;
}

/** Poids des arcs coniques qui tracent un quart d'ellipse exact. */
const QUARTER = Math.SQRT1_2;

function polygonPath(points: number[]): SkPath {
  'worklet';
  const path = Skia.PathBuilder.Make();
  if (points.length >= 6) {
    path.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) path.lineTo(points[i], points[i + 1]);
    path.close();
  }
  return path.detach();
}

/** Ellipse de centre (cx, cy) et de demi-diamètres conjugués a et b : quatre arcs coniques. */
function addDot(path: SkPathBuilder, dot: number[]) {
  'worklet';
  const [cx, cy, ax, ay, bx, by] = dot;
  path.moveTo(cx + ax, cy + ay);
  path.conicTo(cx + ax + bx, cy + ay + by, cx + bx, cy + by, QUARTER);
  path.conicTo(cx - ax + bx, cy - ay + by, cx - ax, cy - ay, QUARTER);
  path.conicTo(cx - ax - bx, cy - ay - by, cx - bx, cy - by, QUARTER);
  path.conicTo(cx + ax - bx, cy + ay - by, cx + ax, cy + ay, QUARTER);
  path.close();
}

function fill(canvas: SkCanvas, dots: number[][], color: string, alpha: number) {
  'worklet';
  if (!dots.length || alpha <= 0) return;
  const path = Skia.PathBuilder.Make();
  for (let i = 0; i < dots.length; i++) addDot(path, dots[i]);
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setColor(Skia.Color(color));
  paint.setAlphaf(alpha);
  canvas.drawPath(path.detach(), paint);
}

function drawMarks(canvas: SkCanvas, marks: MarkFrame, ink: string, tints: string[], width: number, alpha: number) {
  'worklet';
  if (alpha <= 0) return;
  if (marks.lines.length) {
    const path = Skia.PathBuilder.Make();
    for (let i = 0; i < marks.lines.length; i++) {
      const line = marks.lines[i];
      path.moveTo(line[0], line[1]);
      for (let j = 2; j < line.length; j += 2) path.lineTo(line[j], line[j + 1]);
    }
    const paint = Skia.Paint();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color(ink));
    paint.setAlphaf(alpha);
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(width);
    paint.setStrokeCap(StrokeCap.Round);
    paint.setStrokeJoin(StrokeJoin.Round);
    canvas.drawPath(path.detach(), paint);
  }
  fill(canvas, marks.dots, ink, alpha);
  for (let i = 0; i < marks.tinted.length; i++) fill(canvas, marks.tinted[i], tints[i], alpha);
}

export function paintDie(canvas: SkCanvas, frame: DieFrame, look: DieLook, lift: DieLift) {
  'worklet';
  canvas.translate(look.lead, look.lead);
  const outline = polygonPath(frame.outline);

  // L'ombre reste sur le tapis, à la taille du dé posé.
  const dark = Skia.Paint();
  dark.setAntiAlias(true);
  dark.setColor(Skia.Color('#000000'));
  dark.setAlphaf(lift.shade);
  if (lift.blur > 0) dark.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, lift.blur, true));
  canvas.save();
  canvas.translate(lift.dx, lift.dy);
  canvas.drawPath(outline, dark);
  canvas.restore();

  // Le dé grossit autour de son centre : dessiné à la bonne taille, il reste net.
  const half = look.size / 2;
  canvas.translate(half, half);
  canvas.scale(lift.scale, lift.scale);
  canvas.translate(-half, -half);

  // La matière, découpée selon le contour lisse (le maillage, lui, n'est pas adouci sur les bords).
  canvas.save();
  canvas.clipPath(outline, ClipOp.Intersect, true);
  if (frame.indices.length) {
    // Les couleurs sont des tableaux [r, g, b, a], que Skia accepte comme des SkColor.
    const colors = frame.colors as unknown as SkColor[];
    const vertices = Skia.MakeVertices(VertexMode.Triangles, frame.positions, null, colors, frame.indices);
    // « Dst » : seules comptent les couleurs des sommets.
    canvas.drawVertices(vertices, BlendMode.Dst, Skia.Paint());
  }
  const gloss = Skia.Paint();
  gloss.setShader(
    Skia.Shader.MakeRadialGradient(
      vec(look.gloss.x, look.gloss.y),
      look.gloss.r,
      [Skia.Color('rgba(255, 255, 255, 0.42)'), Skia.Color('rgba(255, 255, 255, 0)'), Skia.Color('rgba(0, 0, 0, 0.26)')],
      [0, 0.45, 1],
      TileMode.Clamp,
    ),
  );
  canvas.drawPaint(gloss);
  canvas.restore();

  // Les marques sont gravées : un liseré décalé accroche l'ombre ou la lumière.
  const grooves: string[] = [];
  for (let i = 0; i < look.tints.length; i++) grooves.push(look.groove);
  canvas.save();
  canvas.translate(look.size * 0.006, look.size * 0.008);
  drawMarks(canvas, frame.aside, look.groove, grooves, look.stroke, 0.4 * frame.asideOpacity);
  drawMarks(canvas, frame.front, look.groove, grooves, look.stroke, 0.4);
  canvas.restore();
  drawMarks(canvas, frame.aside, look.ink, look.tints, look.stroke, frame.asideOpacity);
  drawMarks(canvas, frame.front, look.ink, look.tints, look.stroke, 1);
}
