import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '../i18n';
import { RADIUS, usePalette } from './theme';

interface SheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Panneau qui monte du bas de l'écran. Un toucher sur le fond assombri le ferme. */
export function Sheet({ visible, title, onClose, children }: SheetProps) {
  const p = usePalette();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable
          accessibilityLabel={t.common.close}
          style={[StyleSheet.absoluteFill, { backgroundColor: p.overlay }]}
          onPress={onClose}
        />
        <Animated.View
          entering={SlideInDown.duration(240)}
          style={[styles.panel, { backgroundColor: p.surface, borderColor: p.border }]}
        >
          <View style={[styles.grabber, { backgroundColor: p.border }]} />
          <Text accessibilityRole="header" style={[styles.title, { color: p.textStrong }]} numberOfLines={1}>
            {title}
          </Text>
          <ScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 16 }]}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  panel: {
    maxHeight: '88%',
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
  },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: 12 },
  title: { fontSize: 20, fontWeight: '800', paddingHorizontal: 20, marginBottom: 16 },
  content: { paddingHorizontal: 20, gap: 18 },
});
