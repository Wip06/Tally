import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Appearance, AppState, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { tickCountdown } from '../state/countdown';
import { startPremium } from '../state/premium';
import { usePalette } from '../ui/theme';

export default function RootLayout() {
  const p = usePalette();

  // Relit le prix et les achats du compte (sans effet tant que l'offre premium n'est pas en vente).
  useEffect(() => {
    void startPremium();
  }, []);

  // Les intervalles sont suspendus en arrière-plan : on rattrape le retard dès le retour.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', status => {
      if (status === 'active') tickCountdown();
    });
    return () => subscription.remove();
  }, []);

  // Les alertes et le clavier du système suivent le thème choisi.
  useEffect(() => {
    Appearance.setColorScheme(p.dark ? 'dark' : 'light');
  }, [p.dark]);

  const base = p.dark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: { ...base.colors, background: p.bg1, card: p.surface, text: p.text, border: p.border, primary: p.primary },
  };

  return (
    <GestureHandlerRootView style={[styles.root, { backgroundColor: p.bg1 }]}>
      <SafeAreaProvider>
        <ThemeProvider value={navigationTheme}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: p.bg1 } }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="counter/[id]" />
            <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
            <Stack.Screen name="premium" options={{ presentation: 'modal' }} />
          </Stack>
          <StatusBar style={p.dark ? 'light' : 'dark'} />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
