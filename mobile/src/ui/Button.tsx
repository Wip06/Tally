import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type IconName } from './Icon';
import { RADIUS, usePalette } from './theme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps {
  label: string;
  onPress: () => void;
  /** Pour une action qui dure tant que le doigt reste posé. */
  onLongPress?: () => void;
  onPressOut?: () => void;
  variant?: Variant;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, onLongPress, onPressOut, variant = 'primary', icon, style }: ButtonProps) {
  const p = usePalette();
  const look = {
    primary: { background: p.primary, color: p.primaryContrast, border: 'transparent' },
    secondary: { background: p.bg2, color: p.text, border: p.primary },
    ghost: { background: 'transparent', color: p.textMuted, border: 'transparent' },
    danger: { background: p.danger, color: p.dangerContrast, border: 'transparent' },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      onLongPress={onLongPress}
      onPressOut={onPressOut}
      delayLongPress={250}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: look.background, borderColor: look.border },
        pressed && styles.pressed,
        style,
      ]}
    >
      {icon && <Icon name={icon} size={18} color={look.color} />}
      <Text style={[styles.label, { color: look.color }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

interface IconButtonProps {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
}

export function IconButton({ icon, label, onPress, color }: IconButtonProps) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
    >
      <Icon name={icon} color={color ?? p.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
  },
  label: { fontSize: 16, fontWeight: '600' },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  pressed: { opacity: 0.7, transform: [{ scale: 0.97 }] },
});
