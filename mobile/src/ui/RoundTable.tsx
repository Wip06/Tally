import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedRef, useAnimatedStyle, useScrollOffset } from 'react-native-reanimated';

import { tally } from '../core/rounds';
import { prefersDarkText } from '../core/shared';
import { t } from '../i18n';
import { Icon } from './Icon';
import { RADIUS, usePalette } from './theme';

/** En dessous, les scores deviendraient illisibles : le tableau défile sur le côté. */
export const MIN_COLUMN = 72;
const GAP = 6;
const GUTTER = 36;
const ROW_HEIGHT = 48;

export interface RoundColumn {
  key: string;
  name: string;
  color: string;
  total: number;
  leading: boolean;
}

interface RoundTableProps {
  columns: readonly RoundColumn[];
  /** Points de chaque manche, dans l'ordre des colonnes ; `null` : équipe absente. */
  rounds: readonly (readonly (number | null)[])[];
  /** Score de départ d'un décompte : les manches qui passent sous zéro sont barrées. */
  start?: number | null;
  /** Vrai : occupe la hauteur disponible, et les manches défilent sous les totaux. */
  fill?: boolean;
  onPressColumn?: (key: string) => void;
  onPressRound?: (index: number) => void;
}

/** Signe moins typographique, aussi large que le +. */
export const signed = (value: number) => (value < 0 ? `−${-value}` : String(value));

export function columnWidth(available: number, count: number): number {
  return Math.max(MIN_COLUMN, (available - GAP * (count - 1)) / count);
}

export function RoundTable({ columns, rounds, start = null, fill = false, onPressColumn, onPressRound }: RoundTableProps) {
  const p = usePalette();
  const [available, setAvailable] = useState(0);
  const width = columnWidth(available, columns.length);
  const large = columns.length <= 2;
  const tileHeight = large ? 132 : 92;

  const list = useAnimatedRef<Animated.ScrollView>();
  const offset = useScrollOffset(list);
  // Les numéros restent en place quand on glisse sur le côté, et suivent les manches en hauteur.
  const numbersStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -offset.value }] }));

  // La dernière manche doit être visible, à l'ouverture comme après un ajout ; une correction ne fait rien bouger.
  const shownCount = useRef(0);
  const showLast = () => {
    const opening = shownCount.current === 0;
    if (rounds.length > shownCount.current) list.current?.scrollToEnd({ animated: !opening });
    shownCount.current = rounds.length;
  };

  const line = (index: number) => ({ borderBottomColor: p.border, borderBottomWidth: index < rounds.length - 1 ? 1 : 0 });

  const numbers = rounds.map((_, index) => (
    <Pressable
      key={index}
      disabled={!onPressRound}
      accessible={false}
      onPress={() => onPressRound?.(index)}
      style={[styles.number, line(index)]}
    >
      <Text style={[styles.numberText, { color: p.textMuted }]}>{index + 1}</Text>
    </Pressable>
  ));

  const busts = columns.map((_, i) => tally(rounds.map(round => round[i]), start).busts);

  const rows = rounds.map((round, index) => {
    const played = round.filter((value, i): value is number => value !== null && !busts[i][index]);
    const best = Math.max(...played);
    const single = played.filter(value => value === best).length === 1;
    const summary = columns.map((column, i) => `${column.name} ${round[i] === null ? '–' : signed(round[i])}${busts[i][index] ? ` (${t.rounds.bust})` : ''}`).join(', ');
    return (
      <Pressable
        key={index}
        testID={`round-${index + 1}`}
        disabled={!onPressRound}
        accessibilityRole={onPressRound ? 'button' : 'text'}
        accessibilityLabel={`${t.rounds.number(index + 1)}, ${summary}`}
        accessibilityHint={onPressRound ? t.rounds.correct(index + 1) : undefined}
        onPress={() => onPressRound?.(index)}
        style={({ pressed }) => [styles.row, line(index), pressed && { backgroundColor: p.surface }]}
      >
        {round.map((value, i) => {
          const bust = busts[i][index];
          const strong = single && !bust && value === best;
          return (
            <Text
              key={columns[i].key}
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.cell, { width, color: strong ? p.textStrong : p.text, fontWeight: strong ? '800' : '500' }, bust && { color: p.textMuted, textDecorationLine: 'line-through' }]}
            >
              {value === null ? '–' : signed(value)}
            </Text>
          );
        })}
      </Pressable>
    );
  });

  return (
    <View style={[styles.table, fill && styles.fill]}>
      <View style={styles.gutter}>
        <View style={{ height: tileHeight + GAP }} />
        <View style={[styles.clip, fill && styles.fill]}>
          <Animated.View style={fill && numbersStyle}>{numbers}</Animated.View>
        </View>
      </View>
      <ScrollView
        horizontal
        testID="round-columns"
        style={styles.fill}
        bounces={false}
        contentContainerStyle={styles.columns}
        onLayout={event => setAvailable(event.nativeEvent.layout.width)}
      >
        {/* Avant la première mesure, la largeur des colonnes serait fausse. */}
        <View style={[fill && styles.fill, { opacity: available ? 1 : 0 }]}>
          <View style={styles.tiles}>
            {columns.map(column => {
              const ink = prefersDarkText(column.color) ? p.inkDark : '#ffffff';
              return (
                <Pressable
                  key={column.key}
                  disabled={!onPressColumn}
                  accessibilityRole={onPressColumn ? 'button' : 'text'}
                  accessibilityLabel={`${column.name}, ${signed(column.total)}${column.leading ? `, ${t.zone.leader}` : ''}`}
                  accessibilityHint={onPressColumn ? t.zone.edit(column.name) : undefined}
                  onPress={() => onPressColumn?.(column.key)}
                  style={({ pressed }) => [
                    styles.tile,
                    { width, height: tileHeight, backgroundColor: column.color },
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.tileHead}>
                    <Text style={[styles.name, { color: ink, fontSize: large ? 18 : 15 }]} numberOfLines={1}>
                      {column.name}
                    </Text>
                    {column.leading && <Icon name="crown" size={large ? 20 : 16} color={ink} />}
                  </View>
                  <Text
                    style={[styles.total, { color: ink, fontSize: large ? 60 : 25, lineHeight: large ? 72 : 30 }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {signed(column.total)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {fill ? (
            <Animated.ScrollView ref={list} style={styles.fill} bounces={false} onContentSizeChange={showLast}>
              {rows}
            </Animated.ScrollView>
          ) : (
            rows
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  table: { flexDirection: 'row' },
  fill: { flex: 1 },
  gutter: { width: GUTTER },
  clip: { overflow: 'hidden' },
  number: { height: ROW_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  numberText: { fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] },
  columns: { flexGrow: 1 },
  tiles: { flexDirection: 'row', gap: GAP, marginBottom: GAP },
  tile: { borderRadius: RADIUS.md, paddingHorizontal: 6, paddingVertical: 10, justifyContent: 'space-between' },
  tileHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 2, paddingHorizontal: 4 },
  name: { flexShrink: 1, fontWeight: '700' },
  total: { fontWeight: '800', textAlign: 'center', fontVariant: ['tabular-nums'] },
  row: { height: ROW_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: GAP },
  cell: { fontSize: 19, textAlign: 'center', fontVariant: ['tabular-nums'] },
  pressed: { opacity: 0.7 },
});
