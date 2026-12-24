import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  entryModeLabel,
  formatDuration,
  formatLongDate,
  formatTime,
  rankScores,
  verdict,
} from '../../../core/history';
import { entryRounds, entryStart, shownScore } from '../../../core/rounds';
import { prefersDarkText } from '../../../core/shared';
import { t } from '../../../i18n';
import { useAppData } from '../../../state/appData';
import { IconButton } from '../../../ui/Button';
import { ResultSheet } from '../../../ui/ResultSheet';
import { RoundTable } from '../../../ui/RoundTable';
import { Header, Screen } from '../../../ui/Screen';
import { RADIUS, usePalette } from '../../../ui/theme';

/** Détail d'une partie terminée : une carte par équipe, comme pendant la partie. */
export default function HistoryEntryScreen() {
  const { id, entry: index } = useLocalSearchParams<{ id: string; entry: string }>();
  const p = usePalette();
  const counter = useAppData().counters.find(c => c.id === id);
  const entry = counter?.history?.[Number(index)];
  const [sharing, setSharing] = useState(false);

  if (!counter || !entry) {
    return (
      <Screen>
        <Header title={t.history.missing} />
      </Screen>
    );
  }

  const ranked = rankScores(entry);
  const rounds = entryRounds(entry);
  const start = entryStart(entry);
  const meta = [
    formatTime(entry.date),
    entry.startedAt ? formatDuration(entry.startedAt, entry.date) : null,
    entryModeLabel(entry),
    entry.targetScore ? (start === null ? t.history.target(entry.targetScore) : t.history.countdown(start)) : null,
  ].filter(Boolean);

  return (
    <Screen>
      <Header
        title={formatLongDate(entry.date)}
        actions={<IconButton icon="share" label={t.share.title} onPress={() => setSharing(true)} />}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.meta, { color: p.textMuted }]}>{meta.join(' · ')}</Text>
        <Text style={[styles.verdict, { color: p.textStrong }]}>{verdict(entry, ranked)}</Text>
        <View style={styles.grid}>
          {ranked.map((s, i) => {
            const ink = prefersDarkText(s.color) ? p.inkDark : '#ffffff';
            return (
              <View key={i} style={styles.cell}>
                <View
                  style={[
                    styles.card,
                    { backgroundColor: p.surface, borderTopColor: s.color, borderColor: s.rank === 1 ? p.gold : p.surface },
                  ]}
                >
                  <View style={styles.cardHead}>
                    <Text style={[styles.rank, { color: p.textMuted, backgroundColor: p.bg1 }]}>{t.history.rank(s.rank)}</Text>
                    <Text style={[styles.name, { color: p.text }]} numberOfLines={1}>
                      {s.name}
                    </Text>
                  </View>
                  <View style={[styles.score, { backgroundColor: s.color }]}>
                    <Text style={[styles.scoreText, { color: ink }]}>{shownScore(s.score, start)}</Text>
                  </View>
                  {entry.mode === 'tennis' && (
                    <Text style={[styles.detail, { color: p.textMuted }]}>
                      {t.count.sets(s.score)}
                      {s.games ? ` · ${t.count.games(s.games)}` : ''}
                    </Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>
        {rounds.length > 0 && (
          <RoundTable
            rounds={rounds}
            start={start}
            columns={entry.scores.map((s, i) => ({
              key: String(i),
              name: s.name,
              color: s.color,
              total: shownScore(s.score, start),
              leading: entry.winners.length === 1 && entry.winners[0].name === s.name,
            }))}
          />
        )}
      </ScrollView>
      <ResultSheet name={counter.name} entry={sharing ? entry : null} onClose={() => setSharing(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 8 },
  meta: { fontSize: 14 },
  verdict: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 },
  cell: { width: '50%', padding: 6 },
  card: { borderRadius: RADIUS.md, borderWidth: 2, borderTopWidth: 6, padding: 12, gap: 10 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rank: { fontSize: 12, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' },
  name: { flex: 1, fontSize: 15, fontWeight: '700' },
  score: { borderRadius: RADIUS.sm, paddingVertical: 10, alignItems: 'center' },
  scoreText: { fontSize: 32, fontWeight: '800', fontVariant: ['tabular-nums'] },
  detail: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
});
