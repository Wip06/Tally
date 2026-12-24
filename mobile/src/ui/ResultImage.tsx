import type { ComponentRef, Ref } from 'react';
import { PixelRatio, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';

import { resultBands, type ResultBand } from '../core/result';
import { entryRounds, entryStart, shownScore, tally } from '../core/rounds';
import { prefersDarkText, type HistoryEntry } from '../core/shared';
import { locale, t } from '../i18n';
import { Icon } from './Icon';
import { signed } from './RoundTable';
import { usePalette } from './theme';

/** Dessinée sur 1080 × 1350 (le format 4:5 des messageries), puis réduite à la largeur demandée. */
const WIDTH = 1080;
export const RESULT_RATIO = 1350 / WIDTH;
const HEADER = 190;
const FOOTER = 110;
const BODY = WIDTH * RESULT_RATIO - HEADER - FOOTER;
const MARGIN = 72;

/** Hauteur en pixels entiers : sinon un trait du fond apparaît entre deux bandes. */
const whole = (value: number) => PixelRatio.roundToNearestPixel(value);
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

interface ResultImageProps {
  name: string;
  entry: HistoryEntry;
  /** Vrai : le vainqueur, puis le détail des manches. Faux : le classement. */
  withRounds: boolean;
  width: number;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** Image de résultat, aux couleurs du thème de l'app. */
export function ResultImage({ name, entry, withRounds, width, ref }: ResultImageProps) {
  const p = usePalette();
  const k = width / WIDTH;
  const bands = resultBands(entry);
  const rounds = entryRounds(entry);
  const date = new Date(entry.date).toLocaleDateString(locale, { day: 'numeric', month: 'long' });
  const meta = [rounds.length ? t.share.rounds(rounds.length) : null, date].filter(Boolean).join('\n');

  const winners = bands.filter(band => band.rank === 1);
  // Au-dessus d'un long tableau, le vainqueur laisse de la place aux lignes.
  const top = clamp(BODY - 236 - rounds.length * 60, 240, 340);

  return (
    <View
      ref={ref}
      collapsable={false}
      accessible
      accessibilityRole="image"
      accessibilityLabel={t.share.description(name, bands.map(band => `${band.name} ${shownScore(band.score, entryStart(entry))}`))}
      style={{ width, height: width * RESULT_RATIO, backgroundColor: p.bg1 }}
    >
      <View style={[styles.line, { height: whole(HEADER * k), paddingHorizontal: MARGIN * k, gap: 32 * k }]}>
        <Line size={76 * k} style={[styles.shrink, styles.heavy, { color: p.textStrong }]}>
          {name}
        </Line>
        <Text allowFontScaling={false} style={[styles.meta, { fontSize: 36 * k, lineHeight: 47 * k, color: p.text }]}>
          {meta}
        </Text>
      </View>

      {withRounds ? (
        <>
          {winners.map((band, i) => (
            <Band key={i} band={band} entry={entry} tied={winners.length > 1} height={top / winners.length} k={k} />
          ))}
          <Rounds entry={entry} rounds={rounds} height={BODY - top} k={k} />
        </>
      ) : (
        bands.map((band, i) => (
          <Band key={i} band={band} entry={entry} tied={winners.length > 1} height={BODY * band.share} k={k} />
        ))
      )}

      <View style={[styles.brand, { paddingHorizontal: MARGIN * k, gap: 20 * k }]}>
        <Line size={52 * k} style={[styles.heavy, { color: p.textStrong }]}>
          +1
        </Line>
        <Line size={34 * k} style={{ color: p.text, fontWeight: '500' }}>
          {t.share.tagline}
        </Line>
      </View>
    </View>
  );
}

/** Texte sur une ligne, qui rétrécit s'il manque de place et ignore la taille de texte du téléphone. */
function Line({ size, style, children }: { size: number; style?: StyleProp<TextStyle>; children: string }) {
  return (
    <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.4} style={[{ fontSize: size, lineHeight: size * 1.2 }, style]}>
      {children}
    </Text>
  );
}

function Band({ band, entry, tied, height, k }: { band: ResultBand; entry: HistoryEntry; tied: boolean; height: number; k: number }) {
  const p = usePalette();
  const ink = { color: prefersDarkText(band.color) ? p.inkDark : '#ffffff' };
  const start = entryStart(entry);
  const score = shownScore(band.score, start);
  const first = band.rank === 1;
  const label = clamp(height * 0.1, 22, 40);
  const nameSize = first ? clamp(height * 0.32, 34, 120) : clamp(height * 0.34, 30, 120);
  const note = start !== null && score > 0 ? t.share.left : entry.mode === 'tennis' && band.games ? t.count.games(band.games) : null;

  return (
    <View style={[styles.line, { height: whole(height * k), paddingHorizontal: MARGIN * k, gap: 32 * k, backgroundColor: band.color }]}>
      {first ? (
        <View style={styles.shrink}>
          <View style={[styles.row, { gap: 14 * k }]}>
            {!tied && <Icon name="trophy" size={label * 1.4 * k} color={ink.color} />}
            <Line size={label * k} style={[styles.bold, ink]}>
              {tied ? t.share.tie : t.share.victory}
            </Line>
          </View>
          <Line size={nameSize * k} style={[styles.heavy, ink]}>
            {band.name || t.defaults.unnamed}
          </Line>
        </View>
      ) : (
        <View style={[styles.row, styles.shrink, { gap: 28 * k }]}>
          <Line size={clamp(height * 0.2, 26, 44) * k} style={[styles.bold, ink]}>
            {String(band.rank)}
          </Line>
          <Line size={nameSize * k} style={[styles.shrink, styles.bold, ink]}>
            {band.name || t.defaults.unnamed}
          </Line>
        </View>
      )}
      <View style={[styles.row, styles.score, { gap: 24 * k }]}>
        {note && (
          <Line size={clamp(height * 0.18, 24, 40) * k} style={[styles.bold, ink]}>
            {note}
          </Line>
        )}
        <Line size={clamp(height * 0.55, 44, first ? 260 : 200) * k} style={[styles.heavy, styles.digits, ink]}>
          {signed(score)}
        </Line>
      </View>
    </View>
  );
}

function Rounds({ entry, rounds, height, k }: { entry: HistoryEntry; rounds: (number | null)[][]; height: number; k: number }) {
  const p = usePalette();
  const start = entryStart(entry);
  const busts = entry.scores.map((_, i) => tally(rounds.map(round => round[i]), start).busts);
  const row = Math.min((height - 236) / rounds.length, 74);
  const size = Math.min(row * 0.62, 38);
  const cell = { flex: 1, textAlign: 'center' } as const;

  return (
    <View style={{ height: height * k, paddingHorizontal: 56 * k, justifyContent: 'center' }}>
      <View style={[styles.row, { height: 80 * k, gap: 12 * k }]}>
        <View style={{ width: 60 * k }} />
        {entry.scores.map((team, i) => (
          <View key={i} style={[styles.column, styles.row, { gap: 10 * k }]}>
            <View style={{ width: 20 * k, height: 20 * k, borderRadius: 10 * k, backgroundColor: team.color }} />
            <Line size={36 * k} style={[styles.shrink, styles.bold, { color: p.textStrong }]}>
              {team.name || t.defaults.unnamed}
            </Line>
          </View>
        ))}
      </View>
      {rounds.map((round, index) => {
        const played = round.filter((value, i): value is number => value !== null && !busts[i][index]);
        const best = Math.max(...played);
        const single = played.filter(value => value === best).length === 1;
        return (
          <View key={index} style={[styles.row, { height: row * k, gap: 12 * k, borderTopWidth: 2 * k, borderTopColor: p.border }]}>
            <Text allowFontScaling={false} style={[styles.digits, { width: 60 * k, textAlign: 'center', fontSize: size * 0.85 * k, color: p.textMuted }]}>
              {index + 1}
            </Text>
            {round.map((value, i) => {
              const bust = busts[i][index];
              const strong = single && !bust && value === best;
              return (
                <Text
                  key={i}
                  allowFontScaling={false}
                  numberOfLines={1}
                  style={[
                    cell,
                    styles.digits,
                    { fontSize: size * k, color: strong ? p.textStrong : p.text, fontWeight: strong ? '800' : '400' },
                    bust && { color: p.textMuted, textDecorationLine: 'line-through' },
                  ]}
                >
                  {value === null ? '–' : signed(value)}
                </Text>
              );
            })}
          </View>
        );
      })}
      <View style={[styles.row, { height: 112 * k, marginTop: 12 * k, gap: 12 * k }]}>
        <View style={{ width: 60 * k }} />
        {entry.scores.map((team, i) => (
          <View key={i} style={[styles.column, styles.row, { height: 100 * k, borderRadius: 20 * k, paddingHorizontal: 8 * k, backgroundColor: team.color }]}>
            <Line size={52 * k} style={[styles.heavy, styles.digits, { color: prefersDarkText(team.color) ? p.inkDark : '#ffffff' }]}>
              {signed(shownScore(team.score, start))}
            </Line>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'center' },
  column: { flex: 1, justifyContent: 'center' },
  // Le pied de l'image absorbe les arrondis.
  brand: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  shrink: { flexShrink: 1 },
  score: { flexShrink: 0, maxWidth: '60%' },
  meta: { fontWeight: '500', textAlign: 'right' },
  bold: { fontWeight: '700' },
  heavy: { fontWeight: '800' },
  digits: { fontVariant: ['tabular-nums'] },
});
