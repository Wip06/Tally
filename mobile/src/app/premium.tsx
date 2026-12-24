/**
 * Écran d'achat « +1 Premium » : aperçu du thème touché, ce que l'achat contient, acheter, restaurer.
 * Ouvert depuis un thème verrouillé des réglages (`/premium?theme=cosmos`).
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { isFreeTheme } from '../core/availableThemes';
import { PREMIUM_THEMES_HIDDEN } from '../core/premiumSwitch';
import { themeText } from '../core/localized';
import { getTheme, isThemeId, type ThemeId } from '../core/shared';
import { t } from '../i18n';
import { setTheme } from '../state/appData';
import { buyPremium, clearPremiumNotice, reloadPrice, restorePremium, usePremium } from '../state/premium';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { goBack, Screen } from '../ui/Screen';
import { ThemePreview } from '../ui/ThemePreview';
import { usePalette } from '../ui/theme';

/** Montré quand l'écran s'ouvre sans thème précis. */
const FIRST_PREMIUM_THEME: ThemeId = 'soie';

export default function PremiumScreen() {
  const p = usePalette();
  const params = useLocalSearchParams<{ theme?: string }>();
  const themeId: ThemeId = isThemeId(params.theme) && !isFreeTheme(params.theme) ? params.theme : FIRST_PREMIUM_THEME;
  const { name, mood } = themeText(getTheme(themeId));
  const { owned, price, busy, notice } = usePremium();

  // Un message d'une opération précédente ne doit pas suivre d'un écran à l'autre.
  useEffect(() => {
    clearPremiumNotice();
    if (price === null) void reloadPrice();
    return clearPremiumNotice;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // L'offre n'est pas en vente : on ne montre rien, on revient en arrière.
  useEffect(() => {
    if (PREMIUM_THEMES_HIDDEN) goBack();
  }, []);
  if (PREMIUM_THEMES_HIDDEN) return null;

  const applyTheme = () => {
    setTheme(themeId);
    goBack();
  };

  return (
    <Screen edges={Platform.OS === 'ios' ? ['bottom', 'left', 'right'] : ['top', 'bottom', 'left', 'right']}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.title, { color: p.textStrong }]}>
          {t.premium.title}
        </Text>
        <Button label={t.common.close} variant="ghost" onPress={goBack} />
      </View>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemePreview themeId={themeId} />
          <View>
            <Text style={[styles.themeName, { color: p.textStrong }]}>{name}</Text>
            <Text style={[styles.mood, { color: p.textMuted }]}>{mood}</Text>
          </View>
          <Text style={[styles.lead, { color: p.text }]}>{t.premium.lead}</Text>
          <View style={styles.perks}>
            {t.premium.perks.map(perk => (
              <View key={perk} style={styles.perk}>
                <Icon name="check" size={18} color={p.primary} />
                <Text style={[styles.perkText, { color: p.text }]}>{perk}</Text>
              </View>
            ))}
          </View>

          {owned ? (
            <View style={styles.actions}>
              <Text accessibilityRole="header" style={[styles.ownedTitle, { color: p.textStrong }]}>
                {t.premium.ownedTitle}
              </Text>
              <Text style={[styles.lead, { color: p.text }]}>{t.premium.owned}</Text>
              <Button label={t.premium.useTheme(name)} icon="check" onPress={applyTheme} />
            </View>
          ) : (
            <View style={styles.actions}>
              {price === null ? (
                <>
                  <Text style={[styles.lead, { color: p.textMuted }]}>{t.premium.unavailable}</Text>
                  <Button label={t.premium.retry} variant="secondary" onPress={() => void reloadPrice()} />
                </>
              ) : (
                <Button
                  label={busy === 'buying' ? t.premium.buying : t.premium.buy(price)}
                  icon="crown"
                  onPress={() => void buyPremium()}
                />
              )}
              <Button
                label={busy === 'restoring' ? t.premium.restoring : t.premium.restore}
                variant="ghost"
                onPress={() => void restorePremium()}
              />
            </View>
          )}
          {notice && (
            <Text accessibilityLiveRegion="polite" style={[styles.notice, { color: notice === 'failed' ? p.danger : p.textMuted }]}>
              {t.premium.notice[notice]}
            </Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, minHeight: 52 },
  title: { fontSize: 20, fontWeight: '800' },
  content: { padding: 16, gap: 16 },
  themeName: { fontSize: 24, fontWeight: '800' },
  mood: { fontSize: 14, marginTop: 2 },
  lead: { fontSize: 15, lineHeight: 21 },
  perks: { gap: 10 },
  perk: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  perkText: { flex: 1, fontSize: 15, lineHeight: 21 },
  actions: { gap: 10 },
  ownedTitle: { fontSize: 20, fontWeight: '800' },
  notice: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
