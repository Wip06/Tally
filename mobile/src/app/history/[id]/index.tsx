import { router, useLocalSearchParams } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { formatShortDate, plural, rankScores, standings } from '../../../core/history';
import type { HistoryEntry } from '../../../core/shared';
import { useAppData } from '../../../state/appData';
import { Icon } from '../../../ui/Icon';
import { Header, Screen } from '../../../ui/Screen';
import { RADIUS, usePalette } from '../../../ui/theme';

export default function HistoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = usePalette();
  const history = useAppData().counters.find(c => c.id === id)?.history ?? [];

  return (
    <Screen>
      <Header title="Historique des parties" />
      <FlatList
        data={history}
        keyExtractor={(entry, index) => `${entry.date}-${index}`}
        contentContainerStyle={styles.list}
        ListHeaderComponent={history.length ? <Palmares history={history} /> : undefined}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: p.textMuted }]}>
            Aucune partie terminée pour l'instant. Termine une partie et réinitialise les scores pour l'enregistrer ici.
          </Text>
        }
        renderItem={({ item, index }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Voir le détail de la partie"
            onPress={() => router.push({ pathname: '/history/[id]/[entry]', params: { id, entry: String(index) } })}
            style={({ pressed }) => [styles.row, { backgroundColor: p.surface }, pressed && styles.pressed]}
          >
            <View style={styles.rowText}>
              <Text style={[styles.date, { color: p.textMuted }]}>{formatShortDate(item.date)}</Text>
              <View style={styles.result}>
                <View style={[styles.dot, { backgroundColor: item.winners[0]?.color ?? 'transparent' }]} />
                <Text style={[styles.winners, { color: p.textStrong }]} numberOfLines={2}>
                  {item.winners.map(w => w.name).join(' & ')} (
                  {rankScores(item)
                    .map(s => s.score)
                    .join(' - ')}
                  )
                </Text>
              </View>
            </View>
            <Icon name="forward" size={18} color={p.textMuted} />
          </Pressable>
        )}
      />
    </Screen>
  );
}

/** Qui a gagné le plus de parties de ce compteur. */
function Palmares({ history }: { history: readonly HistoryEntry[] }) {
  const p = usePalette();
  return (
    <View style={[styles.palmares, { borderColor: p.border, backgroundColor: p.surface }]}>
      <Text accessibilityRole="header" style={[styles.palmaresTitle, { color: p.textStrong }]}>
        Palmarès · {plural(history.length, 'partie')}
      </Text>
      {standings(history).map(team => (
        <View
          key={team.name}
          accessible
          accessibilityLabel={`${team.name} : ${plural(team.wins, 'victoire')} sur ${plural(team.played, 'partie')}`}
          style={styles.standing}
        >
          <View style={[styles.dot, { backgroundColor: team.color }]} />
          <Text style={[styles.standingName, { color: p.text }]} numberOfLines={1}>
            {team.name}
          </Text>
          <View style={[styles.bar, { backgroundColor: p.bg1 }]}>
            <View style={[styles.barFill, { backgroundColor: team.color, width: `${(team.wins / history.length) * 100}%` }]} />
          </View>
          <Text style={[styles.wins, { color: p.textStrong }]}>{team.wins}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  palmares: { borderRadius: RADIUS.md, borderWidth: 1, padding: 14, gap: 10, marginBottom: 6 },
  palmaresTitle: { fontSize: 16, fontWeight: '800' },
  standing: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  standingName: { width: '32%', fontSize: 15, fontWeight: '600' },
  bar: { flex: 1, height: 10, borderRadius: 5, overflow: 'hidden' },
  barFill: { height: 10, borderRadius: 5 },
  wins: { minWidth: 28, textAlign: 'right', fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
  list: { padding: 16, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: RADIUS.md },
  rowText: { flex: 1, gap: 6 },
  date: { fontSize: 13 },
  result: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  winners: { flex: 1, fontSize: 16, fontWeight: '700' },
  empty: { textAlign: 'center', fontSize: 16, lineHeight: 23, padding: 24 },
  pressed: { opacity: 0.7 },
});
