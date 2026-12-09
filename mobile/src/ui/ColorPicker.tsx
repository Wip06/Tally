import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { getTheme } from '../core/shared';
import { t } from '../i18n';
import { useAppData } from '../state/appData';
import { Button } from './Button';
import { Field } from './Field';
import { usePalette } from './theme';

const HUES = [0, 30, 55, 120, 175, 210, 260, 320];
const LIGHTNESS = [38, 55, 75];

function hslToHex(h: number, s: number, l: number): string {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const value = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(value * 255).toString(16).padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

const MORE_COLORS = LIGHTNESS.flatMap(l => HUES.map(h => hslToHex(h, 70, l)));

const HEX = /^#?([0-9a-f]{6})$/i;

/** Couleurs du thème courant, puis au besoin une palette étendue ou un code hexadécimal. */
export function ColorPicker({ value, onPick }: { value: string; onPick: (color: string) => void }) {
  const p = usePalette();
  const themeColors = getTheme(useAppData().themeId).teamColors;
  const [expanded, setExpanded] = useState(false);
  const [hex, setHex] = useState('');

  const swatch = (color: string) => {
    const selected = color.toLowerCase() === value.toLowerCase();
    return (
      <View key={color} style={styles.cell}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.team.pickColor(color)}
          accessibilityState={{ selected }}
          onPress={() => onPick(color)}
          style={[styles.swatch, { backgroundColor: color, borderColor: selected ? p.textStrong : 'transparent' }]}
        />
      </View>
    );
  };

  return (
    <View style={styles.picker}>
      <View style={styles.grid}>{themeColors.map(swatch)}</View>
      {expanded ? (
        <>
          <View style={styles.grid}>{MORE_COLORS.map(swatch)}</View>
          <Field
            label={t.team.colorCode}
            placeholder="#8caaee"
            value={hex}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={7}
            returnKeyType="done"
            onChangeText={text => {
              setHex(text);
              const match = HEX.exec(text.trim());
              if (match) onPick(`#${match[1].toLowerCase()}`);
            }}
          />
        </>
      ) : (
        <Button label={t.team.otherColor} variant="ghost" onPress={() => setExpanded(true)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 8}%`, aspectRatio: 1, padding: 3 },
  swatch: { flex: 1, borderRadius: 999, borderWidth: 3 },
});
