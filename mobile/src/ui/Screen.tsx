import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { t } from '../i18n';
import { Backdrop } from './Backdrop';
import { IconButton } from './Button';
import { MaterialClock } from './MaterialView';
import { usePalette } from './theme';

export function Screen({ children, edges = ['top', 'bottom', 'left', 'right'] }: { children: ReactNode; edges?: Edge[] }) {
  const p = usePalette();
  return (
    // Le décor passe aussi sous la barre d'état et l'indicateur du bas.
    <View style={[styles.screen, { backgroundColor: p.bg1 }]}>
      <Backdrop />
      <SafeAreaView edges={edges} style={styles.screen}>
        {children}
      </SafeAreaView>
      <MaterialClock />
    </View>
  );
}

export function goBack(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** En-tête avec retour, titre centré à gauche et actions à droite. */
export function Header({ title, actions }: { title: string; actions?: ReactNode }) {
  const p = usePalette();
  return (
    <View style={styles.header}>
      <IconButton icon="back" label={t.common.back} onPress={goBack} />
      <Text accessibilityRole="header" style={[styles.title, { color: p.textStrong }]} numberOfLines={1}>
        {title}
      </Text>
      {actions}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, minHeight: 52 },
  title: { flex: 1, fontSize: 20, fontWeight: '800' },
});
