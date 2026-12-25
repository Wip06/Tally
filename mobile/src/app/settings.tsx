import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { AVAILABLE_THEMES, isAvailableTheme, isFreeTheme, PREMIUM_THEMES_HIDDEN } from '../core/availableThemes';
import { PALETTES } from '../core/palettes';
import { backupError, themeText } from '../core/localized';
import { getTheme, parseBackup, type Theme } from '../core/shared';
import { t } from '../i18n';
import { gameName, restoreBackup, setTheme, useAppData } from '../state/appData';
import { createFullBackup, restoreCustomGames } from '../state/customGames';
import { setGameHidden, useHiddenGames } from '../state/hiddenGames';
import { clearPremiumNotice, restorePremium, usePremium } from '../state/premium';
import { setPref, usePrefs, type Prefs } from '../state/prefs';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { Icon } from '../ui/Icon';
import { MaterialTrial } from '../ui/MaterialTrial';
import { goBack, Screen } from '../ui/Screen';
import { SwitchRow } from '../ui/SwitchRow';
import { RADIUS, usePalette } from '../ui/theme';

const PREFERENCES: readonly { key: keyof Prefs; label: string; hint?: string }[] = [
  // Seuls les thèmes premium sont animés : rien à éteindre tant qu'ils sont cachés.
  ...(!PREMIUM_THEMES_HIDDEN || __DEV__ ? [{ key: 'effects', label: t.settings.effects, hint: t.settings.effectsHint } as const] : []),
  { key: 'haptics', label: t.settings.haptics },
  { key: 'keepAwake', label: t.settings.keepAwake, hint: t.settings.keepAwakeHint },
  { key: 'shakeToRoll', label: t.settings.shakeToRoll },
  { key: 'faceToFace', label: t.settings.faceToFace, hint: t.settings.faceToFaceHint },
  { key: 'confetti', label: t.settings.confetti },
  { key: 'backdrop', label: t.settings.backdrop, hint: t.settings.backdropHint },
  { key: 'hints', label: t.settings.hints, hint: t.settings.hintsHint },
];

/** Ouvre directement la rédaction d'un avis. */
const REVIEW_URL = 'https://apps.apple.com/app/id6844603641?action=write-review';

export default function SettingsScreen() {
  const p = usePalette();
  return (
    // Sur iOS la modale commence déjà sous la barre d'état.
    <Screen edges={Platform.OS === 'ios' ? ['bottom', 'left', 'right'] : ['top', 'bottom', 'left', 'right']}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.title, { color: p.textStrong }]}>
          {t.settings.title}
        </Text>
        <Button label={t.common.close} variant="ghost" onPress={goBack} />
      </View>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {__DEV__ && PREMIUM_THEMES_HIDDEN && <MaterialTrial />}
          <ThemeSection />
          {!PREMIUM_THEMES_HIDDEN && <PremiumSection />}
          <PreferencesSection />
          <HiddenGamesSection />
          <BackupSection />
          {Platform.OS === 'ios' && (
            <Button label={t.settings.rate} variant="ghost" onPress={() => void Linking.openURL(REVIEW_URL).catch(() => undefined)} />
          )}
          <Text style={[styles.version, { color: p.textMuted }]}>{t.settings.version(Constants.expoConfig?.version ?? '')}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function ThemeSection() {
  const p = usePalette();
  const { themeId } = useAppData();
  const current = themeText(getTheme(themeId));
  const premiumOnSale = !PREMIUM_THEMES_HIDDEN;
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: p.textStrong }]}>{t.settings.theme}</Text>
      <Text style={[styles.hint, { color: p.textMuted }]}>
        {t.settings.themeHint}
      </Text>
      {/* Les gratuits d'abord. Les intitulés n'apparaissent que lorsqu'il y a deux groupes. */}
      <ThemeGrid themes={AVAILABLE_THEMES.filter(theme => isFreeTheme(theme.id))} themeId={themeId} title={premiumOnSale ? t.premium.freeThemes : undefined} />
      {premiumOnSale && (
        <ThemeGrid themes={AVAILABLE_THEMES.filter(theme => !isFreeTheme(theme.id))} themeId={themeId} title={t.premium.badge} />
      )}
      <Text style={[styles.mood, { color: p.textMuted }]}>
        {t.settings.themeMood(current.name, current.mood)}
      </Text>
    </View>
  );
}

function ThemeGrid({ themes, themeId, title }: { themes: readonly Theme[]; themeId: string; title?: string }) {
  const p = usePalette();
  return (
    <View>
      {title && (
        <Text accessibilityRole="header" style={[styles.groupTitle, { color: p.textMuted }]}>
          {title}
        </Text>
      )}
      <View style={styles.grid}>
        {themes.map(theme => (
          <ThemeOption key={theme.id} theme={theme} selected={theme.id === themeId} />
        ))}
      </View>
    </View>
  );
}

/** L'aperçu prend les couleurs du thème qu'il représente. */
function ThemeOption({ theme, selected }: { theme: Theme; selected: boolean }) {
  const p = usePalette();
  const preview = PALETTES[theme.id];
  const { name, mood } = themeText(theme);
  const { owned } = usePremium();
  const locked = !isAvailableTheme(theme.id, owned);
  return (
    <View style={styles.cell}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={locked ? `${name}, ${t.premium.locked}` : name}
        accessibilityHint={mood}
        // Un thème premium non acheté ouvre l'écran d'achat, avec son aperçu.
        onPress={() => (locked ? router.push({ pathname: '/premium', params: { theme: theme.id } }) : setTheme(theme.id))}
        style={[styles.option, { backgroundColor: p.surface, borderColor: selected ? p.primary : 'transparent' }]}
      >
        <View style={[styles.preview, { backgroundColor: preview.bg1, borderColor: preview.border }]}>
          <View style={[styles.previewCard, { backgroundColor: preview.surface, borderTopColor: preview.primary }]}>
            <View style={styles.dots}>
              {theme.teamColors.slice(0, 4).map(color => (
                <View key={color} style={[styles.dot, { backgroundColor: color }]} />
              ))}
            </View>
          </View>
        </View>
        <View style={styles.optionName}>
          <Text style={[styles.optionNameText, { color: p.textStrong }]} numberOfLines={1}>
            {name}
          </Text>
          {selected && <Icon name="check" size={14} color={p.primary} />}
          {locked && <Icon name="lock" size={13} color={p.textMuted} />}
        </View>
      </Pressable>
    </View>
  );
}

function PremiumSection() {
  const p = usePalette();
  const { owned, busy, notice } = usePremium();
  // Un message d'une opération précédente ne doit pas rester d'une ouverture à l'autre.
  useEffect(() => clearPremiumNotice, []);
  return (
    <View style={[styles.section, styles.separated, { borderTopColor: p.border }]}>
      <Text style={[styles.sectionTitle, { color: p.textStrong }]}>{t.premium.title}</Text>
      {owned ? (
        <View style={styles.ownedRow}>
          <Icon name="check" size={18} color={p.primary} />
          <Text style={[styles.hint, { color: p.text }]}>{t.premium.ownedTitle}</Text>
        </View>
      ) : (
        <>
          <Text style={[styles.hint, { color: p.textMuted }]}>{t.premium.settingsHint}</Text>
          <Button label={t.premium.discover} icon="crown" variant="secondary" onPress={() => router.push('/premium')} />
          <Button
            label={busy === 'restoring' ? t.premium.restoring : t.premium.restore}
            variant="ghost"
            onPress={() => void restorePremium()}
          />
        </>
      )}
      {notice && (
        <Text accessibilityLiveRegion="polite" style={[styles.status, { color: notice === 'failed' ? p.danger : p.textStrong }]}>
          {t.premium.notice[notice]}
        </Text>
      )}
    </View>
  );
}

function PreferencesSection() {
  const p = usePalette();
  const prefs = usePrefs();
  return (
    <View style={[styles.section, styles.separated, { borderTopColor: p.border }]}>
      <Text style={[styles.sectionTitle, { color: p.textStrong }]}>{t.settings.preferences}</Text>
      {PREFERENCES.map(({ key, label, hint }) => (
        <SwitchRow key={key} label={label} hint={hint} value={prefs[key]} onChange={value => setPref(key, value)} />
      ))}
    </View>
  );
}

/** Absente tant qu'aucun modèle fourni n'est masqué. */
function HiddenGamesSection() {
  const p = usePalette();
  const hidden = useHiddenGames();
  if (!hidden.length) return null;
  return (
    <View style={[styles.section, styles.separated, { borderTopColor: p.border }]}>
      <Text style={[styles.sectionTitle, { color: p.textStrong }]}>{t.games.hiddenTitle}</Text>
      <Text style={[styles.hint, { color: p.textMuted }]}>{t.games.hiddenHint}</Text>
      {hidden.map(id => (
        <Button key={id} label={t.games.show(gameName(id))} variant="secondary" onPress={() => setGameHidden(id, false)} />
      ))}
    </View>
  );
}

function BackupSection() {
  const p = usePalette();
  const { counters, themeId } = useAppData();
  const [restoring, setRestoring] = useState(false);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState<{ message: string; error: boolean } | null>(null);

  const copy = async () => {
    try {
      await Clipboard.setStringAsync(createFullBackup(counters, themeId));
      setStatus({
        message: t.backup.copied(counters.length),
        error: false,
      });
    } catch {
      setStatus({ message: t.backup.copyFailed, error: true });
    }
  };

  const share = () => {
    Share.share({ message: createFullBackup(counters, themeId) }).catch(() =>
      setStatus({ message: t.backup.shareFailed, error: true }),
    );
  };

  const apply = () => {
    const parsed = parseBackup(input);
    if (!parsed.ok) {
      setStatus({ message: backupError(parsed.error), error: true });
      return;
    }
    const replace = () => {
      const count = restoreBackup(parsed.counters, parsed.theme);
      restoreCustomGames(input);
      // Les écrans ouverts peuvent porter sur des compteurs disparus : retour à l'accueil.
      router.dismissTo('/');
      Alert.alert(t.backup.restoredTitle, t.backup.restored(count));
    };
    if (!counters.length) {
      replace();
      return;
    }
    Alert.alert(
      t.backup.replaceTitle,
      t.backup.replace(counters.length, parsed.counters.length),
      [
        { text: t.common.cancel, style: 'cancel' },
        { text: t.backup.replaceAction, style: 'destructive', onPress: replace },
      ],
    );
  };

  return (
    <View style={[styles.section, styles.separated, { borderTopColor: p.border }]}>
      <Text style={[styles.sectionTitle, { color: p.textStrong }]}>{t.backup.title}</Text>
      <Text style={[styles.hint, { color: p.textMuted }]}>
        {t.backup.explanation}
      </Text>
      <Button label={t.backup.copy} variant="secondary" onPress={() => void copy()} />
      <Button label={t.backup.share} variant="ghost" onPress={share} />
      <Button
        label={t.backup.restoreOpen}
        variant="ghost"
        onPress={() => {
          setRestoring(value => !value);
          setStatus(null);
        }}
      />
      {restoring && (
        <>
          <Field
            label={t.backup.field}
            value={input}
            onChangeText={setInput}
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.backupText}
          />
          <Button
            label={t.backup.paste}
            variant="secondary"
            onPress={() => void Clipboard.getStringAsync().then(setInput)}
          />
          <Button label={t.backup.restore} onPress={apply} />
        </>
      )}
      {status && (
        <Text accessibilityLiveRegion="polite" style={[styles.status, { color: status.error ? p.danger : p.textStrong }]}>
          {status.message}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 20, paddingRight: 8, paddingTop: 12 },
  title: { fontSize: 26, fontWeight: '800' },
  content: { padding: 16, gap: 8 },
  section: { gap: 10 },
  separated: { borderTopWidth: 1, paddingTop: 18, marginTop: 10 },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  hint: { fontSize: 14, lineHeight: 20 },
  groupTitle: { fontSize: 13, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', marginTop: 6, marginBottom: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 },
  cell: { width: '33.333%', padding: 4 },
  option: { flex: 1, borderWidth: 2, borderRadius: RADIUS.md, padding: 6, gap: 4 },
  preview: { height: 52, borderRadius: RADIUS.sm, borderWidth: 1, padding: 6 },
  previewCard: { flex: 1, justifyContent: 'center', paddingHorizontal: 6, borderRadius: 8, borderTopWidth: 4 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 3 },
  dot: { width: 11, height: 11, borderRadius: 6 },
  optionName: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3 },
  optionNameText: { flexShrink: 1, fontSize: 13, fontWeight: '700' },
  mood: { fontSize: 13, lineHeight: 18, textAlign: 'center' },
  ownedRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backupText: { minHeight: 100, maxHeight: 160, paddingTop: 10, fontSize: 12, fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), textAlignVertical: 'top' },
  status: { fontSize: 14, fontWeight: '600', lineHeight: 20 },
  version: { fontSize: 12, textAlign: 'center', paddingVertical: 12 },
});
