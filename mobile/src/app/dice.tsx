import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { summarize } from '../core/dice/kinds';
import { t } from '../i18n';
import {
  clearDice,
  getDice,
  removeDie,
  ROLL_MS,
  rollDice,
  startShaking,
  stopShaking,
  toggleHold,
  useDice,
  type TableDie,
} from '../state/dice';
import { usePrefs } from '../state/prefs';
import { Button, IconButton } from '../ui/Button';
import { Die } from '../ui/Die';
import { DicePicker } from '../ui/DicePicker';
import { haptic } from '../ui/haptics';
import { KeepAwake } from '../ui/KeepAwake';
import { Header, Screen } from '../ui/Screen';
import { RADIUS, usePalette } from '../ui/theme';
import { useShake } from '../ui/useShake';

/** Moments des petits chocs qu'on sent pendant qu'un lancer se pose. */
const TOSS_MS = [0, 140, 300, 500, 760];
/** Cadence des chocs tant qu'on secoue. */
const SHAKE_TICK_MS = 110;

export default function DiceScreen() {
  const p = usePalette();
  const { dice, rolling, shaking, history } = useDice();
  const { shakeToRoll, hints } = usePrefs();
  const [table, setTable] = useState({ width: 0, height: 0 });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Le choix des dés se replie dès qu'on lance ; il reste déplié tant que le tapis est vide.
  const [choosing, setChoosing] = useState(() => !getDice().dice.length);
  const pickerOpen = choosing || !dice.length;

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const silence = useCallback(() => timers.current.forEach(clearTimeout), []);
  const feelLanding = useCallback(() => {
    silence();
    timers.current = [
      ...TOSS_MS.map(delay => setTimeout(() => haptic.point(), delay)),
      setTimeout(() => haptic.land(), ROLL_MS),
    ];
  }, [silence]);

  const roll = useCallback(() => {
    if (!rollDice()) return;
    setChoosing(false);
    feelLanding();
  }, [feelLanding]);
  const start = useCallback(() => {
    if (!startShaking()) return;
    setChoosing(false);
    silence();
  }, [silence]);
  const stop = useCallback(() => {
    if (stopShaking()) feelLanding();
  }, [feelLanding]);

  useEffect(() => {
    if (!shaking) return;
    const interval = setInterval(() => haptic.point(), SHAKE_TICK_MS);
    return () => clearInterval(interval);
  }, [shaking]);

  const canShake = useShake(start, stop, shakeToRoll);

  const { total, parts } = summarize(dice);
  const rolled = dice.some(die => die.roll > 0);
  // Chaque dé a sa case sur le tapis, dans laquelle il se pose un peu au hasard.
  const width = table.width || 360;
  const height = table.height || 400;
  const columns = dice.length <= 1 ? 1 : dice.length <= 4 ? 2 : 3;
  const rows = Math.max(1, Math.ceil(dice.length / columns));
  const cellWidth = (width - 16) / columns;
  const size = Math.max(48, Math.floor(Math.min(cellWidth * 0.9, ((height - 16) / rows) * 0.86, 180)));
  // Secoués, les dés se promènent sur le tapis.
  const wander = { x: width * 0.11, y: height * 0.12 };
  const rowHeight = Math.min((height - 16) / rows, size * 1.5);

  const place = (die: TableDie, index: number) => {
    const row = Math.floor(index / columns);
    // Une dernière rangée incomplète reste centrée.
    const inRow = Math.min(columns, dice.length - row * columns);
    return {
      x: (index - row * columns - (inRow - 1) / 2) * cellWidth + (die.pose.x * (cellWidth - size)) / 2,
      y: (row - (rows - 1) / 2) * rowHeight + (die.pose.y * (rowHeight - size)) / 2,
    };
  };

  const hint = !dice.length
    ? t.diceScreen.pickOne
    : shaking
      ? t.diceScreen.stopShaking
      : `${shakeToRoll && canShake ? t.diceScreen.shake : t.diceScreen.hold} · ${t.diceScreen.keep}`;

  return (
    <Screen>
      <KeepAwake />
      <Header title={t.common.dice} actions={dice.length > 0 && <IconButton icon="trash" label={t.diceScreen.clear} onPress={clearDice} />} />

      <View style={styles.result} accessibilityLiveRegion="polite">
        <Text testID="dice-total" style={[styles.total, { color: p.textStrong }]} numberOfLines={1} adjustsFontSizeToFit>
          {rolling ? '…' : !rolled || !dice.length ? ' ' : total === null ? parts.join('  ') : total}
        </Text>
        <Text style={[styles.parts, { color: p.textMuted }]} numberOfLines={1}>
          {!rolling && rolled && total !== null && dice.length > 1 ? parts.join(' · ') : ' '}
        </Text>
      </View>

      <View
        style={[styles.table, { backgroundColor: p.bg2, borderColor: p.border }]}
        testID="dice-table"
        onLayout={event => {
          const layout = event.nativeEvent.layout;
          setTable({ width: layout.width, height: layout.height });
        }}
      >
        {/* Le tapis, plus clair sous la lampe. */}
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%">
            <Defs>
              <RadialGradient id="felt" cx="42%" cy="34%" r="80%">
                <Stop offset="0" stopColor={p.surface} />
                <Stop offset="1" stopColor={p.bg2} />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#felt)" />
          </Svg>
        </View>
        <View style={[styles.stitching, { borderColor: p.border }]} pointerEvents="none" />
        {dice.map((die, index) => {
          const { x, y } = place(die, index);
          return (
            <View key={die.key} style={[styles.spot, { left: width / 2 + x - size / 2, top: height / 2 + y - size / 2 }]}>
              <Die
                die={die}
                size={size}
                x={x}
                y={y}
                throwFrom={height * 0.75}
                busy={dice.length > 1}
                shaking={shaking && !die.held}
                wander={wander}
                result={parts[index]}
                onPress={() => {
                  haptic.key();
                  toggleHold(die.key);
                }}
                onLongPress={() => {
                  haptic.minus();
                  removeDie(die.key);
                }}
              />
            </View>
          );
        })}
      </View>

      <Text style={[styles.history, { color: p.textMuted }]} numberOfLines={1}>
        {history.length > 1 ? t.diceScreen.before(history.slice(rolling ? 0 : 1).join('  ·  ')) : ' '}
      </Text>
      {hints && <Text style={[styles.hint, { color: p.textMuted }]}>{hint}</Text>}

      <DicePicker dice={dice} open={pickerOpen} onToggle={() => setChoosing(!pickerOpen)} onPick={() => setChoosing(true)} />

      {/* Un toucher lance ; maintenu, les dés roulent jusqu'à ce qu'on relâche. */}
      <Button
        label={dice.some(die => die.held) ? t.diceScreen.rerollOthers : t.diceScreen.roll}
        onPress={roll}
        onLongPress={start}
        onPressOut={stop}
        style={styles.roll}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  result: { alignItems: 'center', paddingHorizontal: 16, minHeight: 92 },
  total: { fontSize: 56, fontWeight: '800', fontVariant: ['tabular-nums'] },
  parts: { fontSize: 15, fontWeight: '600' },
  table: { flex: 1, marginHorizontal: 12, marginVertical: 6, borderRadius: RADIUS.lg, borderWidth: 5, overflow: 'hidden' },
  stitching: { position: 'absolute', top: 6, left: 6, right: 6, bottom: 6, borderRadius: RADIUS.lg - 10, borderWidth: 1.5, borderStyle: 'dashed' },
  spot: { position: 'absolute' },
  history: { fontSize: 13, textAlign: 'center', paddingHorizontal: 16 },
  hint: { fontSize: 12, fontWeight: '600', textAlign: 'center', paddingVertical: 8, paddingHorizontal: 12 },
  roll: { marginHorizontal: 12, marginTop: 10, marginBottom: 8, minHeight: 56 },
});
