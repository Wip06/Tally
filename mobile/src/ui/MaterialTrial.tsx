/** Choix d'une matière à l'essai, dans les réglages. Affiché en développement seulement, donc sans traduction. */
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { themeText } from '../core/localized';
import { MATERIAL_IDS } from '../core/materials';
import { getTheme } from '../core/shared';
import { setMaterial, useMaterialId } from '../state/material';
import { usePalette } from './theme';

export function MaterialTrial() {
  const p = usePalette();
  const current = useMaterialId();
  return (
    <View style={styles.section}>
      <Text style={[styles.title, { color: p.textStrong }]}>Matières à l’essai</Text>
      <Text style={[styles.hint, { color: p.textMuted }]}>Choisis-en une, puis ouvre un compteur. Visible seulement en développement.</Text>
      <View style={styles.chips}>
        {[null, ...MATERIAL_IDS].map(id => {
          const selected = id === current;
          const name = id && themeText(getTheme(id)).name;
          return (
            <Pressable
              key={id ?? 'none'}
              accessibilityRole="button"
              accessibilityLabel={name ? `Matière ${name}` : 'Aucune matière'}
              accessibilityState={{ selected }}
              onPress={() => setMaterial(id)}
              style={[styles.chip, { backgroundColor: selected ? p.primary : p.surface, borderColor: p.border }]}
            >
              <Text style={[styles.label, { color: selected ? p.primaryContrast : p.text }]}>{name ?? 'Aucune'}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10, marginBottom: 14 },
  title: { fontSize: 18, fontWeight: '700' },
  hint: { fontSize: 14, lineHeight: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 999, borderWidth: 1 },
  label: { fontSize: 15, fontWeight: '600' },
});
