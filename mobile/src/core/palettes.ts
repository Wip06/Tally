import type { ThemeId } from './shared';

/**
 * Couleurs d'interface de chaque thème, reprises de ../styles.css ([data-theme="…"]).
 * À tenir à jour des deux côtés : le site les définit en CSS, qu'on ne peut pas importer ici.
 * Les couleurs d'équipe, elles, viennent directement de ../src/themes.ts.
 */
export interface Palette {
  dark: boolean;
  bg1: string;
  bg2: string;
  surface: string;
  border: string;
  text: string;
  textStrong: string;
  textMuted: string;
  primary: string;
  primaryContrast: string;
  danger: string;
  dangerContrast: string;
  gold: string;
  /** Texte foncé posé sur une couleur d'équipe claire. */
  inkDark: string;
  overlay: string;
  art1: string;
  art3: string;
}

export const PALETTES: Record<ThemeId, Palette> = {
  frappe: {
    dark: true,
    bg1: '#303446', bg2: '#292c3c', surface: '#414559', border: '#51576d',
    text: '#c6d0f5', textStrong: '#ffffff', textMuted: '#a5adce',
    primary: '#ca9ee6', primaryContrast: '#232634',
    danger: '#e78284', dangerContrast: '#232634',
    gold: '#e5c890', inkDark: '#232634', overlay: 'rgba(35, 38, 52, 0.6)',
    art1: '#8caaee', art3: '#85c1dc',
  },
  feutre: {
    dark: true,
    bg1: '#123329', bg2: '#0b231c', surface: '#1b4436', border: '#2b5c49',
    text: '#ece6d3', textStrong: '#fffaf0', textMuted: '#a7c0b2',
    primary: '#efe6d2', primaryContrast: '#10261f',
    danger: '#e0604f', dangerContrast: '#10261f',
    gold: '#e2b13c', inkDark: '#10261f', overlay: 'rgba(6, 20, 15, 0.6)',
    art1: '#6fb3e8', art3: '#e2b13c',
  },
  terrain: {
    dark: false,
    bg1: '#edf2f8', bg2: '#dfe8f3', surface: '#ffffff', border: '#d2dcea',
    text: '#1b2a41', textStrong: '#0b1526', textMuted: '#5a6a82',
    primary: '#1f5fd1', primaryContrast: '#ffffff',
    danger: '#d93d3d', dangerContrast: '#ffffff',
    gold: '#b4d10f', inkDark: '#0b1526', overlay: 'rgba(11, 21, 38, 0.4)',
    art1: '#0fa3a3', art3: '#f4c20d',
  },
  arcade: {
    dark: true,
    bg1: '#17112e', bg2: '#0d0920', surface: '#241a48', border: '#3a2d6c',
    text: '#e9e4ff', textStrong: '#ffffff', textMuted: '#a99fd8',
    primary: '#ff4fae', primaryContrast: '#17112e',
    danger: '#ff5c5c', dangerContrast: '#17112e',
    gold: '#ffe14d', inkDark: '#120c26', overlay: 'rgba(8, 5, 20, 0.65)',
    art1: '#3de0ff', art3: '#ffe14d',
  },
  braise: {
    dark: true,
    bg1: '#2a1720', bg2: '#1c0f15', surface: '#3a2230', border: '#573447',
    text: '#f6e6e0', textStrong: '#fff8f4', textMuted: '#c9a7a6',
    primary: '#ff8a5b', primaryContrast: '#2a1720',
    danger: '#ff5d6e', dangerContrast: '#2a1720',
    gold: '#ffc857', inkDark: '#22121a', overlay: 'rgba(20, 8, 14, 0.6)',
    art1: '#e57ad8', art3: '#ffc857',
  },
  carnet: {
    dark: false,
    bg1: '#f7f8fb', bg2: '#eceff5', surface: '#ffffff', border: '#d7dce8',
    text: '#1c2547', textStrong: '#0d1430', textMuted: '#5d6688',
    primary: '#2541b2', primaryContrast: '#ffffff',
    danger: '#9f1239', dangerContrast: '#ffffff',
    gold: '#e03131', inkDark: '#0d1430', overlay: 'rgba(13, 20, 48, 0.35)',
    art1: '#1c7ed6', art3: '#e03131',
  },
  contraste: {
    dark: true,
    bg1: '#0a0a0a', bg2: '#000000', surface: '#1a1a1a', border: '#5a5a5a',
    text: '#f5f5f5', textStrong: '#ffffff', textMuted: '#cfcfcf',
    primary: '#ffd400', primaryContrast: '#000000',
    danger: '#ff7a6b', dangerContrast: '#000000',
    gold: '#ffffff', inkDark: '#000000', overlay: 'rgba(0, 0, 0, 0.75)',
    art1: '#56b4e9', art3: '#e69f00',
  },
  ardoise: {
    dark: true,
    bg1: '#2b3136', bg2: '#22272b', surface: '#353d43', border: '#4b555d',
    text: '#e8ebe6', textStrong: '#ffffff', textMuted: '#b4bebc',
    primary: '#f5e6a3', primaryContrast: '#22272b',
    danger: '#f19a93', dangerContrast: '#22272b',
    gold: '#ffd166', inkDark: '#1d2226', overlay: 'rgba(12, 15, 17, 0.65)',
    art1: '#9fd0e8', art3: '#f4b6c2',
  },
  provence: {
    dark: false,
    bg1: '#faf3e3', bg2: '#f1e6cc', surface: '#fffaf0', border: '#e2d2b0',
    text: '#3d2f25', textStrong: '#24190f', textMuted: '#70604b',
    primary: '#a84b24', primaryContrast: '#ffffff',
    danger: '#b3261e', dangerContrast: '#ffffff',
    gold: '#8f6400', inkDark: '#24190f', overlay: 'rgba(61, 47, 37, 0.4)',
    art1: '#6d7f3a', art3: '#8f7ac0',
  },
  lagon: {
    dark: true,
    bg1: '#073b4c', bg2: '#052a37', surface: '#0d4e61', border: '#1c6b80',
    text: '#e3f6f5', textStrong: '#ffffff', textMuted: '#a6d3d8',
    primary: '#ff8f77', primaryContrast: '#052a37',
    danger: '#ff8095', dangerContrast: '#052a37',
    gold: '#ffd97d', inkDark: '#042530', overlay: 'rgba(2, 20, 28, 0.65)',
    art1: '#2ec4b6', art3: '#ffd97d',
  },
  sakura: {
    dark: false,
    bg1: '#fff5f7', bg2: '#fde7ee', surface: '#ffffff', border: '#f4cdd9',
    text: '#4a2536', textStrong: '#2d101f', textMuted: '#80536a',
    primary: '#b02e60', primaryContrast: '#ffffff',
    danger: '#c22525', dangerContrast: '#ffffff',
    gold: '#8c6800', inkDark: '#2d101f', overlay: 'rgba(74, 37, 54, 0.35)',
    art1: '#9575cd', art3: '#6fa287',
  },
  cosmos: {
    dark: true,
    bg1: '#0f1530', bg2: '#080c1f', surface: '#1a2247', border: '#2f3a6b',
    text: '#dfe5ff', textStrong: '#ffffff', textMuted: '#a3aedb',
    primary: '#8fb4ff', primaryContrast: '#080c1f',
    danger: '#ff7b8a', dangerContrast: '#080c1f',
    gold: '#ffd27a', inkDark: '#0a0f24', overlay: 'rgba(3, 5, 16, 0.7)',
    art1: '#6fe3d2', art3: '#ffd27a',
  },
};
