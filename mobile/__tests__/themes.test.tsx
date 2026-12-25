/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { PALETTES, type Palette } from '../src/core/palettes';
import { getTheme, luminance, prefersDarkText, setCurrentTheme, THEMES, THEME_IDS } from '../src/core/shared';
import { MOBILE_TEAM_COLORS } from '../src/core/teamColors';
import { createItem, addTeam, getAppData, restoreBackup, setTheme } from '../src/state/appData';

const contrast = (a: string, b: string) => {
  const [low, high] = [luminance(a)!, luminance(b)!].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

// ---------- Le site (CSS) et l'app mobile (TypeScript) doivent donner les mêmes couleurs ----------

const css = readFileSync(join(__dirname, '../../styles.css'), 'utf8');

const CSS_NAMES: Record<Exclude<keyof Palette, 'dark'>, string> = {
  bg1: 'bg-1', bg2: 'bg-2', surface: 'surface', border: 'border',
  text: 'text', textStrong: 'text-strong', textMuted: 'text-muted',
  primary: 'primary', primaryContrast: 'primary-contrast',
  danger: 'danger', dangerContrast: 'danger-contrast',
  gold: 'gold', inkDark: 'ink-dark', overlay: 'overlay', art1: 'art-1', art3: 'art-3',
};

/** Thèmes que le site n'a pas. */
const APP_ONLY: readonly string[] = ['soie', 'aurore', 'encre', 'kintsugi', 'opale', 'abysses', 'neon', 'mercure', 'velours', 'brume', 'manga', 'village', 'tokyo', 'pixel'];

describe.each(THEME_IDS)('thème %s', id => {
  const palette = PALETTES[id];
  const { teamColors } = THEMES.find(t => t.id === id)!;

  (APP_ONLY.includes(id) ? it.skip : it)('a les mêmes couleurs sur le site et sur mobile', () => {
    const block = new RegExp(`\\[data-theme="${id}"\\] \\{([^}]*)\\}`).exec(css)?.[1];
    expect(block).toBeDefined();
    const vars = new Map([...block!.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));

    for (const [key, name] of Object.entries(CSS_NAMES)) {
      expect([name, vars.get(name)]).toEqual([name, palette[key as keyof typeof CSS_NAMES]]);
    }
    expect(/color-scheme:\s*(\w+)/.exec(block!)?.[1]).toBe(palette.dark ? 'dark' : 'light');
  });

  it('a 12 couleurs d’équipe distinctes', () => {
    expect(new Set(teamColors.map(c => c.toLowerCase())).size).toBe(12);
  });

  it('reste lisible', () => {
    const pairs: [string, string, string, number][] = [
      ['texte sur le fond', palette.text, palette.bg1, 4.5],
      ['texte sur une surface', palette.text, palette.surface, 4.5],
      ['texte discret sur une surface', palette.textMuted, palette.surface, 3],
      ['texte du bouton principal', palette.primaryContrast, palette.primary, 4.5],
      ['texte du bouton danger', palette.dangerContrast, palette.danger, 3],
      // Le score, écrit en très grand sur la couleur de l'équipe.
      ...teamColors.map((color): [string, string, string, number] => [
        `score sur ${color}`,
        prefersDarkText(color) ? palette.inkDark : '#ffffff',
        color,
        3,
      ]),
    ];
    const unreadable = pairs
      .filter(([, fg, bg, minimum]) => contrast(fg, bg) < minimum)
      .map(([label, fg, bg]) => `${label} : ${contrast(fg, bg).toFixed(2)}`);
    expect(unreadable).toEqual([]);
  });
});

it('retrouve les couleurs de départ après avoir essayé tous les thèmes', () => {
  restoreBackup([], 'frappe');
  const id = createItem('score', 'Arc-en-ciel', '');
  for (let i = 0; i < 10; i++) addTeam(id);
  const colors = () => getAppData().counters[0].teams.map(t => t.color);
  const initial = colors();

  for (const themeId of [...THEME_IDS.slice(1), 'frappe' as const]) setTheme(themeId);
  expect(colors()).toEqual(initial);
});

// ---------- Couleurs d'équipe propres à l'app ----------

describe('couleurs d’équipe de l’app', () => {
  it('remplacent celles du site pour les thèmes concernés, et seulement ceux-là', () => {
    for (const id of THEME_IDS) {
      const own = MOBILE_TEAM_COLORS[id];
      if (own) expect(getTheme(id).teamColors).toEqual(own);
    }
    // Un thème sans couleurs propres garde celles du site.
    expect(MOBILE_TEAM_COLORS.frappe).toBeUndefined();
    expect(getTheme('frappe').teamColors[0]).toBe('#e78284');
  });

  it('sont celles que proposent les nouvelles équipes', () => {
    restoreBackup([], 'frappe');
    setCurrentTheme('cosmos');
    try {
      const id = createItem('score', 'Test', '');
      const [nous, eux] = getAppData().counters.find(c => c.id === id)!.teams;
      expect([nous.color, eux.color]).toEqual([MOBILE_TEAM_COLORS.cosmos![9], MOBILE_TEAM_COLORS.cosmos![8]]);
    } finally {
      setCurrentTheme('frappe');
    }
  });
});
