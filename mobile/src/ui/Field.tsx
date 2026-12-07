import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { RADIUS, usePalette } from './theme';

export function FieldLabel({ children }: { children: string }) {
  const p = usePalette();
  return <Text style={[styles.label, { color: p.textMuted }]}>{children}</Text>;
}

export function Field({ label, style, ...props }: TextInputProps & { label: string }) {
  const p = usePalette();
  return (
    <View>
      <FieldLabel>{label}</FieldLabel>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={p.textMuted}
        selectionColor={p.primary}
        {...props}
        style={[styles.input, { backgroundColor: p.bg1, borderColor: p.border, color: p.text }, style]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: { fontSize: 16, minHeight: 48, paddingHorizontal: 14, borderRadius: RADIUS.sm, borderWidth: 1 },
});
