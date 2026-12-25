/**
 * Aperçu d'un thème premium sur l'écran d'achat : son décor animé, avec deux zones d'équipe habillées,
 * pour montrer ce que l'on achète. Dessiné comme en jeu.
 */
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { MATERIALS, materialOf } from '../core/materials';
import { PALETTES } from '../core/palettes';
import { getTheme, prefersDarkText, type ThemeId } from '../core/shared';
import { MaterialView, PreviewClock } from './MaterialView';
import type { Size } from './random';
import { RADIUS } from './theme';

const HEIGHT = 200;
const GAP = 12;
const SCORES = [14, 9] as const;

export function ThemePreview({ themeId }: { themeId: ThemeId }) {
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const palette = PALETTES[themeId];
  const materialId = materialOf(themeId);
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
      {size.width > 0 && (
        <View style={styles.zones}>
          {SCORES.map((score, i) => {
            const color = colors[i === 0 ? 1 : 6];
            const ink = material?.ink ?? (prefersDarkText(color) ? palette.inkDark : '#ffffff');
            return (
              <View key={i} style={[styles.zone, { backgroundColor: color }]}>
                {materialId && <MaterialView id={materialId} kind="zone" {...zone} color={color} seed={i + 1} />}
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
