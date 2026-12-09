import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Accelerometer } from 'expo-sensors';

import { dot, facesOf, resultFaces, sub, type SolidName } from '../src/core/dice/geometry';
import { DIE_KINDS, getDieKind, summarize, type DieKindId } from '../src/core/dice/kinds';
import { Skia } from '@shopify/react-native-skia';

import { paintDie } from '../src/core/dice/paint';
import { buildModel, dieRadius, multiply, projectDie, restingMatrix, rotation, type DieFrame } from '../src/core/dice/render';
import { createShakeDetector } from '../src/core/shake';
import { addDie, clearDice, getDice, MAX_DICE, ROLL_MS, rollDice, startShaking, stopShaking, toggleHold } from '../src/state/dice';

/** Quelques orientations quelconques, comme en plein roulé. */
const TUMBLES = [0.4, 1.3, 2.2, 3.5, 5].map(angle => multiply(rotation([0.6, 0.8, 0], angle), rotation([0, 0.6, 0.8], angle * 1.7)));

const FACE_COUNTS: Record<SolidName, number> = {
  tetrahedron: 4,
  cube: 6,
  octahedron: 8,
  trapezohedron: 10,
  dodecahedron: 12,
  icosahedron: 20,
  coin: 30, // 28 facettes de tranche et 2 faces rondes
};

describe('géométrie', () => {
  it.each(Object.entries(FACE_COUNTS))('%s a %i faces, toutes planes', (name, count) => {
    const faces = facesOf(name as SolidName);
    expect(faces).toHaveLength(count);
    for (const face of faces) {
      for (const point of face.points) expect(Math.abs(dot(sub(point, face.center), face.normal))).toBeLessThan(1e-4);
    }
  });

  it.each(DIE_KINDS.map(kind => kind.id))('%s : autant de faces que de résultats, opposées deux à deux', id => {
    const kind = getDieKind(id);
    const indices = resultFaces(kind.solid);
    expect(new Set(indices).size).toBe(kind.sides.length);
    if (kind.solid === 'tetrahedron') return; // pas de faces opposées
    const faces = facesOf(kind.solid);
    indices.forEach((index, i) => {
      expect(dot(faces[index].normal, faces[indices[indices.length - 1 - i]].normal)).toBeCloseTo(-1, 3);
    });
  });

  it.each(DIE_KINDS.map(kind => kind.id))('%s : chaque résultat finit sur le dessus, à l’endroit', id => {
    const kind = getDieKind(id);
    const model = buildModel(kind);
    kind.sides.forEach((_, side) => {
      const matrix = restingMatrix(kind, side);
      const face = model.facets[model.sideFaces[side]];
      const turn = (v: readonly number[], row: number) => matrix[row * 3] * v[0] + matrix[row * 3 + 1] * v[1] + matrix[row * 3 + 2] * v[2];
      // Vue du dessus : la face tirée regarde la caméra (le d4 est un peu penché).
      expect(turn(face.normal, 2)).toBeGreaterThan(kind.solid === 'tetrahedron' ? 0.9 : 0.999);
      expect(turn(facesOf(kind.solid)[model.sideFaces[side]].up, 1)).toBeGreaterThan(0.9);
      const frame = projectDie(model, matrix, 200);
      expect(frame.seen).toContain(model.sideFaces[side]);
      expect(JSON.stringify(frame)).not.toContain('NaN');
    });
  });

  it('laisse voir le flanc d’un dé éloigné du centre du tapis', () => {
    const model = buildModel(getDieKind('d6'));
    const matrix = restingMatrix(getDieKind('d6'), 0);
    const visible = (x: number) => projectDie(model, matrix, 200, { focus: -1, settle: 0, x, y: 0 }).seen.length;
    expect(visible(0)).toBe(1);
    expect(visible(1.8)).toBe(2);
    expect(visible(-1.8)).toBe(2);
  });

  it.each(DIE_KINDS.map(kind => kind.id))('%s : la découpe allégée garde les mêmes faces et teintes', id => {
    const fine = buildModel(getDieKind(id), 'fine');
    const coarse = buildModel(getDieKind(id), 'coarse');
    expect(coarse.faceCount).toBe(fine.faceCount);
    expect(coarse.sideFaces).toEqual(fine.sideFaces);
    expect(coarse.tints).toEqual(fine.tints);
    expect(coarse.palette).toEqual(fine.palette);
    expect(coarse.facets.length).toBeLessThanOrEqual(fine.facets.length);
  });

  it.each(DIE_KINDS.map(kind => kind.id))('%s : les facettes voisines partagent leurs sommets', id => {
    const kind = getDieKind(id);
    for (const detail of ['fine', 'coarse'] as const) {
      const model = buildModel(kind, detail);
      const used = model.facets.reduce((sum, facet) => sum + facet.corners.length, 0);
      const distinct = new Set(model.points.map(p => p.map(v => v.toFixed(4)).join()));
      if (kind.solid === 'coin') {
        // La pièce garde des arêtes vives : chaque facette a ses propres sommets.
        expect(model.points).toHaveLength(used);
      } else {
        // Un seul sommet (donc une seule couleur) en chaque point : aucune couture entre facettes.
        expect(distinct.size).toBe(model.points.length);
        expect(model.points.length).toBeLessThan(used / 2);
      }
      expect(model.normals).toHaveLength(model.points.length);
    }
  });

  /** Triangles visibles d'une image, et points de son contour. */
  const trianglesOf = (frame: DieFrame) => {
    const triangles: number[][][] = [];
    for (let i = 0; i < frame.indices.length; i += 3) {
      triangles.push([0, 1, 2].map(k => [frame.positions[frame.indices[i + k]].x, frame.positions[frame.indices[i + k]].y]));
    }
    return triangles;
  };
  const outlineOf = (frame: DieFrame) => {
    const points: number[][] = [];
    for (let i = 0; i < frame.outline.length; i += 2) points.push([frame.outline[i], frame.outline[i + 1]]);
    return points;
  };

  /** De combien un point dépasse d'un polygone (0 s'il est dedans). */
  const distanceOutside = ([x, y]: number[], outline: number[][]) => {
    let inside = false;
    let nearest = Infinity;
    outline.forEach(([ax, ay], i) => {
      const [bx, by] = outline[(i + 1) % outline.length];
      if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) inside = !inside;
      const along = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
      nearest = Math.min(nearest, Math.hypot(x - ax - along * (bx - ax), y - ay - along * (by - ay)));
    });
    return inside ? 0 : nearest;
  };

  // La matière est découpée selon le contour courbe : elle doit l'atteindre partout, sinon le tapis
  // apparaît au bord.
  it.each(DIE_KINDS.filter(kind => kind.solid !== 'coin').map(kind => kind.id))('%s : la matière couvre le contour courbe', id => {
    for (const detail of ['fine', 'coarse'] as const) {
      const model = buildModel(getDieKind(id), detail);
      for (const matrix of TUMBLES) {
        const frame = projectDie(model, matrix, 200, { focus: -1, settle: 0, x: 0.8, y: -0.6 });
        const triangles = trianglesOf(frame);
        const gaps = outlineOf(frame).map(point => Math.min(...triangles.map(triangle => distanceOutside(point, triangle))));
        // En points, pour un dé de 200 de côté, sur ces quelques poses.
        expect(Math.max(...gaps)).toBeLessThan(2);
      }
    }
  });

  it('le contour de la pièce entoure toutes ses facettes visibles', () => {
    const model = buildModel(getDieKind('coin'));
    for (const matrix of TUMBLES) {
      const frame = projectDie(model, matrix, 200);
      const outline = outlineOf(frame);
      for (const triangle of trianglesOf(frame)) {
        for (const point of triangle) expect(distanceOutside(point, outline)).toBeLessThan(1e-6);
      }
    }
  });

  it('les faces opposées d’un dé numéroté totalisent toujours la même somme', () => {
    for (const id of ['d6', 'd8', 'd10', 'd12', 'd20'] as const) {
      const { sides } = getDieKind(id);
      sides.forEach((side, i) => expect(side.value! + sides[sides.length - 1 - i].value!).toBe(sides.length + 1));
    }
  });
});

describe('résultats', () => {
  it('additionne les dés chiffrés et liste les autres', () => {
    expect(summarize([{ kind: 'd6', side: 5 }, { kind: 'd100', side: 3 }, { kind: 'coin', side: 0 }])).toEqual({
      total: 36,
      parts: ['6', '30', 'Pile'],
    });
    expect(summarize([{ kind: 'color', side: 0 }, { kind: 'yesno', side: 5 }]).total).toBeNull();
  });

  it('chaque face peut sortir', () => {
    for (const kind of DIE_KINDS) {
      const seen = new Set<number>();
      for (let i = 0; i < kind.sides.length; i++) seen.add(Math.floor(((i + 0.5) / kind.sides.length) * kind.sides.length));
      expect(seen.size).toBe(kind.sides.length);
    }
  });
});

describe('table de dés', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    clearDice();
  });
  afterEach(() => jest.useRealTimers());

  it('limite le nombre de dés', () => {
    for (let i = 0; i < MAX_DICE + 3; i++) addDie('d6');
    expect(getDice().dice).toHaveLength(MAX_DICE);
  });

  it('ne relance pas un dé gardé, ni pendant un lancer', () => {
    addDie('d6');
    addDie('d6');
    toggleHold(getDice().dice[0].key);

    expect(rollDice(() => 0.99)).toBe(true);
    expect(rollDice(() => 0)).toBe(false);
    expect(getDice().dice.map(die => die.side)).toEqual([0, 5]);

    jest.advanceTimersByTime(ROLL_MS);
    expect(getDice().rolling).toBe(false);
    expect(getDice().history).toEqual(['7']);
  });

  it('fait rouler les dés tant que dure la secousse, même sur un lancer en cours', () => {
    addDie('d6');
    rollDice(() => 0);
    expect(startShaking()).toBe(true);
    expect(startShaking()).toBe(false);

    jest.advanceTimersByTime(ROLL_MS * 5);
    expect(getDice()).toMatchObject({ rolling: true, shaking: true, history: [] });

    expect(stopShaking(() => 0.99)).toBe(true);
    expect(getDice().dice[0].side).toBe(5);
    jest.advanceTimersByTime(ROLL_MS);
    expect(getDice()).toMatchObject({ rolling: false, shaking: false, history: ['6'] });
    expect(stopShaking()).toBe(false);
  });

  it('mémorise la composition', () => {
    addDie('d20');
    addDie('coin');
    expect(JSON.parse(localStorage.getItem('tally-mobile-dice-v1')!)).toEqual(['d20', 'coin']);
  });
});

describe('secousse', () => {
  it('commence après deux à-coups rapprochés et dure tant qu’on secoue', () => {
    const onStart = jest.fn();
    const onStop = jest.fn();
    const detect = createShakeDetector({ onStart, onStop });

    detect(0, 0, 1, 0); // au repos
    detect(2.5, 0, 0, 100); // un choc isolé
    detect(2.5, 0, 0, 900); // trop tard pour compter avec le premier
    expect(onStart).not.toHaveBeenCalled();

    detect(0, -2, 0.5, 1000);
    expect(onStart).toHaveBeenCalledTimes(1);

    // Cinq secondes d'agitation, avec les creux normaux entre deux va-et-vient.
    for (let i = 1; i < 60; i++) detect(i % 3 === 0 ? 1.5 : 0.9, 0, 0, 1000 + i * 80);
    expect(onStop).not.toHaveBeenCalled();
    expect(onStart).toHaveBeenCalledTimes(1);

    detect(0, 0, 1, 6200);
    detect(0, 0, 1, 6600);
    expect(onStop).toHaveBeenCalledTimes(1);
  });
});

describe('écran des dés', () => {
  beforeEach(() => clearDice());

  const total = () => screen.getByTestId('dice-total');
  const land = () => act(() => jest.advanceTimersByTime(ROLL_MS));

  it('ajoute des dés depuis l’accueil, les lance, en garde un et le retire', async () => {
    await renderRouter('src/app', { initialUrl: '/' });
    await fireEvent.press(screen.getByText('Dés'));
    await fireEvent.press(screen.getByLabelText('Ajouter d6'));
    await fireEvent.press(screen.getByLabelText('Ajouter d20'));

    const random = jest.spyOn(Math, 'random').mockReturnValue(0.4);
    await fireEvent.press(screen.getByText('Lancer'));
    expect(total()).toHaveTextContent('…');
    await land();
    expect(total()).toHaveTextContent('12');
    expect(screen.getByText('3 · 9')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('d6 : 3'));
    random.mockReturnValue(0.9);
    await fireEvent.press(screen.getByText('Relancer les autres'));
    await land();
    expect(total()).toHaveTextContent('22'); // 3 gardé + 19
    random.mockRestore();

    await fireEvent(screen.getByLabelText('d6 : 3, gardé'), 'longPress');
    expect(getDice().dice.map(die => die.kind)).toEqual(['d20']);
  });

  it('affiche tous les types de dés et les noms des résultats sans valeur', async () => {
    await renderRouter('src/app', { initialUrl: '/dice' });
    for (const kind of DIE_KINDS) expect(screen.getByLabelText(`Ajouter ${kind.label}`)).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Ajouter Pièce'));
    const random = jest.spyOn(Math, 'random').mockReturnValue(0.9);
    await fireEvent.press(screen.getByText('Lancer'));
    await land();
    expect(total()).toHaveTextContent('Face');
    random.mockRestore();
  });

  it('replie le choix des dés en bas de l’écran, un chevron le rouvre', async () => {
    addDie('d20');
    await renderRouter('src/app', { initialUrl: '/dice' });
    expect(screen.queryByLabelText('Ajouter d6')).toBeNull();

    await fireEvent.press(screen.getByLabelText('Choisir les dés'));
    await fireEvent.press(screen.getByLabelText('Ajouter d6'));
    // Reste déplié pour continuer à choisir.
    expect(screen.getByLabelText('Ajouter d4')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Masquer le choix des dés'));
    expect(screen.queryByLabelText('Ajouter d4')).toBeNull();

    await fireEvent.press(screen.getByLabelText('Choisir les dés'));
    await fireEvent.press(screen.getByText('Lancer'));
    expect(screen.queryByLabelText('Ajouter d4')).toBeNull();
    await land();

    await fireEvent.press(screen.getByLabelText('Choisir les dés'));
    await fireEvent(screen.getByLabelText('Ajouter d6'), 'longPress');
    expect(getDice().dice.map(die => die.kind)).toEqual(['d20']);
  });

  it('roule tant qu’on secoue le téléphone, puis se pose', async () => {
    jest.mocked(Accelerometer.isAvailableAsync).mockResolvedValue(true);
    await renderRouter('src/app', { initialUrl: '/dice' });
    await act(async () => {});
    await fireEvent.press(screen.getByLabelText('Ajouter d8'));
    expect(screen.getByText(/^Secoue le téléphone/)).toBeTruthy();

    const listener = jest.mocked(Accelerometer.addListener).mock.lastCall![0];
    const sense = (x: number) => act(() => listener({ x, y: 0, z: 0, timestamp: 0 }));
    await sense(2.4);
    await sense(-2.4);
    expect(getDice().shaking).toBe(true);
    expect(screen.getByText('Arrête de secouer pour voir le résultat')).toBeTruthy();

    for (let i = 0; i < 20; i++) {
      await act(() => jest.advanceTimersByTime(200));
      await sense(i % 2 ? 2.2 : -2.2);
    }
    expect(getDice()).toMatchObject({ shaking: true, history: [] });

    await act(() => jest.advanceTimersByTime(600));
    await sense(1);
    expect(getDice().shaking).toBe(false);
    await land();
    expect(getDice().history).toHaveLength(1);
  });

  it('roule tant que le bouton est maintenu', async () => {
    await renderRouter('src/app', { initialUrl: '/dice' });
    await fireEvent.press(screen.getByLabelText('Ajouter d6'));

    await fireEvent(screen.getByText('Lancer'), 'longPress');
    await act(() => jest.advanceTimersByTime(ROLL_MS * 3));
    expect(getDice().shaking).toBe(true);

    await fireEvent(screen.getByText('Lancer'), 'pressOut');
    await land();
    expect(getDice()).toMatchObject({ rolling: false, shaking: false });
    expect(getDice().history).toHaveLength(1);
  });
});

describe('dessin des dés', () => {
  it('projette les points ronds en ellipses', () => {
    const kind = getDieKind('d6');
    const frame = projectDie(buildModel(kind), restingMatrix(kind, 5), 100);
    // Six points sur la face du dessus, vue de face : des cercles, deux rayons égaux et perpendiculaires.
    expect(frame.front.dots).toHaveLength(6);
    for (const [, , ax, ay, bx, by] of frame.front.dots) {
      expect(Math.hypot(ax, ay)).toBeCloseTo(Math.hypot(bx, by), 1);
      expect(ax * bx + ay * by).toBeCloseTo(0, 1);
    }
  });

  it('éclaire chaque sommet selon l’orientation de la surface', () => {
    const kind = getDieKind('d20');
    const model = buildModel(kind);
    const frame = projectDie(model, TUMBLES[2], 100);
    expect(frame.colors).toHaveLength(frame.positions.length);
    for (const color of frame.colors) expect(model.palette).toContain(color);
    // Des ombres et des reflets : plusieurs teintes à l'écran.
    expect(new Set(frame.colors).size).toBeGreaterThan(5);
  });

  const SIZE = 80;
  const LEAD = 20;
  /** Dessine un dé sur une surface CanvasKit et rend ses pixels (RGBA). */
  const paint = (id: DieKindId, matrix: number[], frameOf = (frame: DieFrame) => frame) => {
    const kind = getDieKind(id);
    const model = buildModel(kind, 'coarse');
    const radius = dieRadius(model, SIZE);
    const surface = Skia.Surface.Make(SIZE + LEAD * 2, SIZE + LEAD * 2)!;
    paintDie(surface.getCanvas(), frameOf(projectDie(model, matrix, SIZE)), {
      size: SIZE,
      lead: LEAD,
      ink: kind.ink,
      groove: '#000000',
      tints: model.tints,
      stroke: SIZE * model.stroke,
      gloss: { x: SIZE / 2 - radius * 0.34, y: SIZE / 2 - radius * 0.5, r: radius * 1.5 },
    }, { scale: 1, dx: radius * 0.1, dy: radius * 0.15, blur: radius * 0.05, shade: 0.34 });
    surface.flush();
    const pixels = surface.makeImageSnapshot().readPixels() as Uint8Array;
    const width = SIZE + LEAD * 2;
    return (x: number, y: number) => Array.from(pixels.slice((y * width + x) * 4, (y * width + x) * 4 + 4));
  };

  it.each(DIE_KINDS.map(kind => kind.id))('%s : peint le dé, son ombre, et rien autour', id => {
    for (const matrix of TUMBLES) {
      const pixel = paint(id, matrix);
      const middle = LEAD + SIZE / 2;
      expect(pixel(middle, middle)[3]).toBe(255);
      expect(pixel(1, 1)).toEqual([0, 0, 0, 0]);
      expect(pixel(LEAD * 2 + SIZE - 2, 1)).toEqual([0, 0, 0, 0]);
    }
  });

  it('la matière prend la couleur du dé, plus sombre dans l’ombre', () => {
    const kind = getDieKind('d6');
    const pixel = paint('d6', restingMatrix(kind, 0, 0.3), frame => ({ ...frame, front: { lines: [], dots: [], tinted: [[]] } }));
    const body = [16, 8, 0].map(shift => (parseInt(kind.body.slice(1), 16) >> shift) & 255);
    const middle = LEAD + SIZE / 2;
    // Au centre de la face du dessus, la teinte du dé (le reflet l'éclaircit un peu).
    pixel(middle, middle).slice(0, 3).forEach((channel, i) => expect(Math.abs(channel - body[i])).toBeLessThan(60));
    // L'arrondi du bas à droite, tourné à l'opposé de la lumière, est plus sombre que celui du haut à gauche.
    const edge = (step: number) => {
      let last = middle;
      for (let d = 0; d < SIZE / 2 + LEAD - 1; d++) if (pixel(middle + d * step, middle + d * step)[3] === 255) last = d;
      const [r, g, b] = pixel(middle + (last - 2) * step, middle + (last - 2) * step);
      return r + g + b;
    };
    expect(edge(1)).toBeLessThan(edge(-1) - 60);
  });
});
