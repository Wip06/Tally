import * as Sharing from 'expo-sharing';
import { useRef, useState, type ComponentRef } from 'react';
import { Alert, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { MAX_IMAGE_ROUNDS, roundsFitImage } from '../core/result';
import { entryRounds } from '../core/rounds';
import type { HistoryEntry } from '../core/shared';
import { t } from '../i18n';
import { Button } from './Button';
import { RESULT_RATIO, ResultImage } from './ResultImage';
import { Segmented } from './Segmented';
import { Sheet } from './Sheet';
import { RADIUS, usePalette } from './theme';

const STYLE_OPTIONS = [
  { value: 'ranking', label: t.share.ranking },
  { value: 'rounds', label: t.share.withRounds },
] as const;

interface ResultSheetProps {
  name: string;
  /** Partie à partager ; `null` : panneau fermé. */
  entry: HistoryEntry | null;
  onClose: () => void;
}

export function ResultSheet({ entry, ...props }: ResultSheetProps) {
  return entry ? <ResultForm entry={entry} {...props} /> : null;
}

function ResultForm({ name, entry, onClose }: ResultSheetProps & { entry: HistoryEntry }) {
  const p = usePalette();
  const screen = useWindowDimensions();
  const [look, setLook] = useState<'ranking' | 'rounds'>('ranking');
  const image = useRef<ComponentRef<typeof View>>(null);
  const busy = useRef(false);

  const hasRounds = entryRounds(entry).length > 0;
  const fits = roundsFitImage(entry);
  // L'image est capturée telle qu'affichée : la plus grande possible, sans faire défiler le panneau.
  const width = Math.floor(Math.min(screen.width - 40, (screen.height * 0.5) / RESULT_RATIO, 360));

  const share = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const uri = await captureRef(image, { format: 'png', result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: t.share.title });
    } catch (e) {
      console.warn('Partage du résultat impossible.', e);
      Alert.alert(t.share.title, t.backup.shareFailed);
    } finally {
      busy.current = false;
    }
  };

  return (
    <Sheet visible title={t.share.title} onClose={onClose}>
      {hasRounds && fits && <Segmented options={STYLE_OPTIONS} value={look} onChange={setLook} />}
      <View style={[styles.frame, { borderColor: p.border }]}>
        <ResultImage ref={image} name={name} entry={entry} withRounds={look === 'rounds' && hasRounds && fits} width={width} />
      </View>
      {hasRounds && !fits && <Text style={[styles.note, { color: p.textMuted }]}>{t.share.tooLong(MAX_IMAGE_ROUNDS)}</Text>}
      <Button label={t.share.send} icon="share" onPress={() => void share()} />
      <Button label={t.common.close} variant="ghost" onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  // Le cadre arrondi reste hors de l'image capturée.
  frame: { alignSelf: 'center', borderRadius: RADIUS.md, borderWidth: 1, overflow: 'hidden' },
  note: { fontSize: 13, lineHeight: 18, textAlign: 'center' },
});
