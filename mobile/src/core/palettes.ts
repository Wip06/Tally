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
  // Les thèmes suivants n'existent que dans l'app : pas d'équivalent dans styles.css.
  soie: {
    dark: true, bg1: '#171316', bg2: '#0f0c0e', surface: '#2a2328', border: '#4a3f46',
    text: '#eadfe4', textStrong: '#ffffff', textMuted: '#b8a9b1',
    primary: '#e8c9a0', primaryContrast: '#2a1d14', danger: '#e8637a', dangerContrast: '#1c0a0f',
    gold: '#e8c98a', inkDark: '#171316', overlay: 'rgba(10, 7, 9, 0.6)', art1: '#c4304f', art3: '#3a5cc8',
  },
  aurore: {
    dark: true, bg1: '#071020', bg2: '#040a16', surface: '#12203a', border: '#27405f',
    text: '#d6e8f5', textStrong: '#ffffff', textMuted: '#93adc4',
    primary: '#4df0ac', primaryContrast: '#04231a', danger: '#ff7a94', dangerContrast: '#2a0610',
    gold: '#ffe08a', inkDark: '#071020', overlay: 'rgba(2, 6, 14, 0.6)', art1: '#3df5a0', art3: '#b46bff',
  },
  encre: {
    dark: false, bg1: '#f1f0ec', bg2: '#e4e3de', surface: '#fbfbf9', border: '#cfcec8',
    text: '#26272e', textStrong: '#111216', textMuted: '#5e606a',
    primary: '#24489c', primaryContrast: '#ffffff', danger: '#b92f26', dangerContrast: '#ffffff',
    gold: '#c07a14', inkDark: '#15161b', overlay: 'rgba(20, 21, 27, 0.4)', art1: '#24489c', art3: '#c8372d',
  },
  kintsugi: {
    dark: true, bg1: '#161514', bg2: '#0e0d0d', surface: '#292624', border: '#57493a',
    text: '#eee3d0', textStrong: '#fff6e2', textMuted: '#b8a88e',
    primary: '#e6b655', primaryContrast: '#291b06', danger: '#e2705c', dangerContrast: '#230b06',
    gold: '#f3c765', inkDark: '#161514', overlay: 'rgba(8, 7, 7, 0.6)', art1: '#e6b655', art3: '#1f4e79',
  },
  opale: {
    dark: false, bg1: '#f6f3fb', bg2: '#eae5f5', surface: '#ffffff', border: '#d8d0ea',
    text: '#3a3262', textStrong: '#211a45', textMuted: '#686089',
    primary: '#6a4fd0', primaryContrast: '#ffffff', danger: '#c73863', dangerContrast: '#ffffff',
    gold: '#e8a53a', inkDark: '#2b2350', overlay: 'rgba(43, 35, 80, 0.35)', art1: '#ff86ad', art3: '#66bdff',
  },
  abysses: {
    dark: true, bg1: '#04222f', bg2: '#021520', surface: '#0c3444', border: '#1f5566',
    text: '#d5eef2', textStrong: '#ffffff', textMuted: '#8fb9c4',
    primary: '#4fe0d2', primaryContrast: '#03272a', danger: '#ff7f68', dangerContrast: '#2b0b05',
    gold: '#ffd77a', inkDark: '#04222f', overlay: 'rgba(1, 12, 19, 0.6)', art1: '#12b5b0', art3: '#4a7dff',
  },
  velours: {
    dark: true,
    bg1: '#123329', bg2: '#0b231c', surface: '#1b4436', border: '#2b5c49',
    text: '#ece6d3', textStrong: '#fffaf0', textMuted: '#a7c0b2',
    primary: '#efe6d2', primaryContrast: '#10261f',
    danger: '#e0604f', dangerContrast: '#10261f',
    gold: '#e2b13c', inkDark: '#10261f', overlay: 'rgba(6, 20, 15, 0.6)',
    art1: '#6fb3e8', art3: '#e2b13c',
  },
  neon: {
    dark: true,
    bg1: '#17112e', bg2: '#0d0920', surface: '#241a48', border: '#3a2d6c',
    text: '#e9e4ff', textStrong: '#ffffff', textMuted: '#a99fd8',
    primary: '#ff4fae', primaryContrast: '#17112e',
    danger: '#ff5c5c', dangerContrast: '#17112e',
    gold: '#ffe14d', inkDark: '#120c26', overlay: 'rgba(8, 5, 20, 0.65)',
    art1: '#3de0ff', art3: '#ffe14d',
  },
  brume: {
    dark: false,
    bg1: '#faf3e3', bg2: '#f1e6cc', surface: '#fffaf0', border: '#e2d2b0',
    text: '#3d2f25', textStrong: '#24190f', textMuted: '#70604b',
    primary: '#a84b24', primaryContrast: '#ffffff',
    danger: '#b3261e', dangerContrast: '#ffffff',
    gold: '#8f6400', inkDark: '#24190f', overlay: 'rgba(61, 47, 37, 0.4)',
    art1: '#6d7f3a', art3: '#8f7ac0',
  },
  mercure: {
    dark: true, bg1: '#15181d', bg2: '#0c0e12', surface: '#252a32', border: '#434b57',
    text: '#dfe4ec', textStrong: '#ffffff', textMuted: '#a3adbb',
    primary: '#cfd8e6', primaryContrast: '#14181e', danger: '#ff8095', dangerContrast: '#2b0a12',
    gold: '#ffd97d', inkDark: '#14181e', overlay: 'rgba(6, 8, 11, 0.65)', art1: '#4cc9f0', art3: '#ffd97d',
  },
  manga: {
    dark: false, bg1: '#f8f7f3', bg2: '#ecebe6', surface: '#ffffff', border: '#c9c8c4',
    text: '#26242c', textStrong: '#0e0d12', textMuted: '#5d5b65',
    primary: '#c8202f', primaryContrast: '#ffffff', danger: '#b3261e', dangerContrast: '#ffffff',
    gold: '#c8202f', inkDark: '#17151c', overlay: 'rgba(14, 13, 18, 0.45)', art1: '#1f5fd1', art3: '#f4c20d',
  },
  village: {
    dark: false, bg1: '#e3f3fd', bg2: '#cfe8f8', surface: '#ffffff', border: '#bcd8ea',
    text: '#24384a', textStrong: '#0f2130', textMuted: '#4d6678',
    primary: '#c2461a', primaryContrast: '#ffffff', danger: '#b3261e', dangerContrast: '#ffffff',
    gold: '#c98a10', inkDark: '#14212c', overlay: 'rgba(15, 33, 48, 0.4)', art1: '#e8763a', art3: '#3f9a52',
  },
  tokyo: {
    dark: true, bg1: '#0c0c1c', bg2: '#070712', surface: '#1b1b36', border: '#36365f',
    text: '#e4e4fa', textStrong: '#ffffff', textMuted: '#a4a4cc',
    primary: '#ff6fb1', primaryContrast: '#2a0719', danger: '#ff7272', dangerContrast: '#2a0707',
    gold: '#ffe27a', inkDark: '#0c0c1c', overlay: 'rgba(4, 4, 12, 0.7)', art1: '#ff6fb1', art3: '#4de0ff',
  },
  pixel: {
    dark: true, bg1: '#17132e', bg2: '#0f0c20', surface: '#292249', border: '#463b74',
    text: '#ece6ff', textStrong: '#ffffff', textMuted: '#aea3d6',
    primary: '#ffcf5a', primaryContrast: '#2a1d05', danger: '#ff6f7d', dangerContrast: '#2a070c',
    gold: '#ffe14d', inkDark: '#17132e', overlay: 'rgba(8, 6, 18, 0.7)', art1: '#ffcf5a', art3: '#6fe0ff',
  },
};
