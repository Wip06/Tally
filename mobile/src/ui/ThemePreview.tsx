/**
 * Aperçu d'un thème premium sur l'écran d'achat : son décor animé, avec deux zones d'équipe habillées,
 * pour montrer ce que l'on achète. Dessiné avec les composants des thèmes (`scenes/`), comme en jeu.
 */
import { useIsFocused } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { MATERIALS, THEME_MATERIALS } from '../core/materials';
import { PALETTES } from '../core/palettes';
import { getTheme, prefersDarkText, type ThemeId } from '../core/shared';
import { MaterialView, PreviewClock } from './MaterialView';
import { THEME_SCENES } from './scenes';
import { SceneMotion } from './scenes/motion';
import type { Size } from './scenes/random';
import { seedOf } from './scenes/random';
import { RADIUS } from './theme';

const HEIGHT = 200;
const GAP = 12;
const SCORES = [14, 9] as const;

export function ThemePreview({ themeId }: { themeId: ThemeId }) {
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  // Comme le décor des écrans : la scène ne bouge que visible, et pas avec les animations réduites.
  const focused = useIsFocused();
  const reducedMotion = useReducedMotion();
  const palette = PALETTES[themeId];
  const scenes = THEME_SCENES[themeId];
  const materialId = THEME_MATERIALS[themeId];
  const material = materialId && MATERIALS[materialId];
  const colors = getTheme(themeId).teamColors;
  const zone: Size = { width: (size.width - GAP * 3) / 2, height: size.height - GAP * 2 };

  return (
    <View
      testID="theme-preview"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={event => setSize(event.nativeEvent.layout)}
      style={[styles.card, { backgroundColor: palette.bg1, borderColor: palette.border }]}
    >
      {size.width > 0 && materialId && (
        <>
          <PreviewClock />
          <MaterialView id={materialId} kind="back" {...size} />
        </>
      )}
      {size.width > 0 && scenes && (
        <SceneMotion.Provider value={focused && !reducedMotion}>
          <View style={StyleSheet.absoluteFill}>
            <scenes.Scene palette={palette} {...size} />
          </View>
        </SceneMotion.Provider>
      )}
      {size.width > 0 && (
        <View style={styles.zones}>
          {SCORES.map((score, i) => {
            const color = colors[i === 0 ? 1 : 6];
            const dark = prefersDarkText(color);
            const ink = material?.ink ?? (dark ? palette.inkDark : '#ffffff');
            return (
              <View key={i} style={[styles.zone, { backgroundColor: color }]}>
                {materialId && <MaterialView id={materialId} kind="zone" {...zone} color={color} seed={i + 1} />}
                {scenes && <scenes.Skin {...zone} seed={seedOf(`preview-${themeId}-${i}`)} onLight={dark} />}
                <Text style={[styles.score, { color: ink }, material?.font]}>{score}</Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { height: HEIGHT, borderRadius: RADIUS.lg, borderWidth: 1, overflow: 'hidden' },
  zones: { flex: 1, flexDirection: 'row', gap: GAP, padding: GAP },
  zone: { flex: 1, borderRadius: RADIUS.md, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  score: { fontSize: 56, fontWeight: '900' },
});
