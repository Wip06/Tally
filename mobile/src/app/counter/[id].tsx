import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { MAX_TILES } from '../../core/board';
import { stepOf, targetMessage } from '../../core/options';
import { currentResult } from '../../core/result';
import { countdownStart, gameModeOf, roundsOf, shownScore } from '../../core/rounds';
import { targetScoreOf, type Counter, type HistoryEntry, type Team } from '../../core/shared';
import { t } from '../../i18n';
import {
  addTeam,
  duplicateCounter,
  getAppData,
  removeCounter,
  removePoint,
  resetMatch,
  saveRound,
  scorePoint,
  setScore,
  setServing,
  toggleServing,
  useAppData,
} from '../../state/appData';
import { onCountdownFinish } from '../../state/countdown';
import { usePrefs } from '../../state/prefs';
import { askForReviewIfDue, countFinishedMatch } from '../../state/review';
import { dismissUndo } from '../../state/undo';
import { Button, IconButton } from '../../ui/Button';
import { Celebration } from '../../ui/Celebration';
import { confirmRemoveTeam } from '../../ui/confirmRemoveTeam';
import { CounterSheet } from '../../ui/CounterSheet';
import { haptic } from '../../ui/haptics';
import { KeepAwake } from '../../ui/KeepAwake';
import { Header, Screen } from '../../ui/Screen';
import { ResultSheet } from '../../ui/ResultSheet';
import { RoundSheet } from '../../ui/RoundSheet';
import { RoundTable } from '../../ui/RoundTable';
import { ScorePadSheet } from '../../ui/ScorePadSheet';
import { TeamBoard } from '../../ui/TeamBoard';
import { TeamSheet } from '../../ui/TeamSheet';
import { TimerPanel } from '../../ui/TimerPanel';
import { UndoToast } from '../../ui/UndoToast';
import { usePalette } from '../../ui/theme';

/** Durée de fermeture d'un panneau avant de naviguer (iOS refuse deux transitions à la fois). */
const SHEET_CLOSE_MS = 350;
/** Laisse voir la remise à zéro avant de demander un avis. */
const REVIEW_DELAY_MS = 1500;

function hintFor(counter: Counter): string {
  if (gameModeOf(counter) === 'rounds') {
    const target = targetScoreOf(counter);
    const hint = roundsOf(counter).length ? t.rounds.hintCorrect : t.rounds.hintStart;
    if (target === null) return hint;
    return `${countdownStart(counter) === null ? t.history.target(target) : t.history.countdown(target)} · ${hint}`;
  }
  const remove = t.game.hintSwipeLeft;
  if (counter.mode === 'manual') return `${t.game.hintEnter} · ${remove}`;
  const step = stepOf(counter);
  const tap = counter.mode === 'tennis' ? t.game.hintPoint : t.game.hintTap(step);
  const minus = counter.teams.length > MAX_TILES ? t.game.hintMinusButton(step) : t.game.hintSwipeDown(step);
  return `${tap} · ${minus} · ${remove}`;
}

export default function CounterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = usePalette();
  const data = useAppData();
  const { hints } = usePrefs();
  const counter = data.counters.find(c => c.id === id);

  const [editedTeamId, setEditedTeamId] = useState<string | null>(null);
  const [padTeamId, setPadTeamId] = useState<string | null>(null);
  const [editedRound, setEditedRound] = useState<number | 'new' | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [celebration, setCelebration] = useState<{ key: number; message: string; confetti: boolean; result?: boolean } | null>(null);
  const [shared, setShared] = useState<HistoryEntry | null>(null);
  const pending = useRef<ReturnType<typeof setTimeout>>(undefined);
  const reviewTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const celebrate = useCallback(
    (message: string, confetti = true, result = false) => setCelebration({ key: Date.now(), message, confetti, result }),
    [],
  );
  const endCelebration = useCallback(() => setCelebration(null), []);

  // « Annuler » ne concerne que l'écran où l'action a eu lieu.
  useEffect(
    () => () => {
      clearTimeout(pending.current);
      clearTimeout(reviewTimer.current);
      dismissUndo();
    },
    [],
  );

  useFocusEffect(
    useCallback(
      () =>
        onCountdownFinish(finishedId => {
          if (finishedId === id) celebrate(t.game.timeUp);
        }),
      [id, celebrate],
    ),
  );

  if (!counter) {
    return (
      <Screen>
        <Header title={t.game.missingTitle} />
        <View style={styles.missing}>
          <Text style={{ color: p.textMuted }}>{t.game.missing}</Text>
          <Button label={t.game.home} onPress={() => router.dismissTo('/')} />
        </View>
      </Screen>
    );
  }

  const timer = counter.type === 'timer';
  const teamById = (teamId: string | null) => counter.teams.find(t => t.id === teamId) ?? null;

  // Le message dépend des scores à jour, pas de ceux du dernier rendu.
  const announceTarget = (team: Team) => {
    const current = getAppData().counters.find(c => c.id === counter.id) ?? counter;
    celebrate(targetMessage(current, team), true, true);
  };

  const shareResult = () => {
    const current = getAppData().counters.find(c => c.id === counter.id);
    setCelebration(null);
    setShared(current ? currentResult(current) : null);
  };

  const drawStarter = () => {
    const team = counter.teams[Math.floor(Math.random() * counter.teams.length)];
    if (counter.mode === 'tennis') setServing(counter.id, team.id);
    celebrate(t.game.starts(team.name), false);
  };

  const duplicate = () =>
    afterSettings(() => {
      const copyId = duplicateCounter(counter.id);
      if (copyId) router.replace({ pathname: '/counter/[id]', params: { id: copyId } });
    });

  const press = (team: Team) => {
    if (counter.mode === 'manual') {
      setPadTeamId(team.id);
      return;
    }
    haptic.point();
    if (scorePoint(counter.id, team.id)) announceTarget(team);
  };

  const minus = (team: Team) => {
    haptic.minus();
    removePoint(counter.id, team.id);
  };

  const reset = () => {
    if (!resetMatch(counter.id)) return;
    countFinishedMatch();
    clearTimeout(reviewTimer.current);
    reviewTimer.current = setTimeout(() => {
      // Partie déjà relancée (ou remise à zéro annulée) : ne pas déranger, la prochaine fin de partie redemandera.
      const current = getAppData().counters.find(c => c.id === counter.id);
      if (current?.teams.every(team => !team.score)) void askForReviewIfDue();
    }, REVIEW_DELAY_MS);
  };

  const confirmReset = () => {
    Alert.alert(t.common.reset, timer ? t.game.resetTimerConfirm : t.game.resetConfirm, [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.common.reset, style: 'destructive', onPress: reset },
    ]);
  };

  const afterSettings = (action: () => void) => {
    setSettingsOpen(false);
    pending.current = setTimeout(action, SHEET_CLOSE_MS);
  };

  const confirmDelete = () => {
    Alert.alert(
      timer ? t.confirmDelete.timerTitle : t.confirmDelete.counterTitle,
      timer ? t.confirmDelete.timer(counter.name) : t.confirmDelete.counter(counter.name),
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.common.delete,
          style: 'destructive',
          onPress: () =>
            afterSettings(() => {
              router.dismissTo('/');
              removeCounter(counter.id);
            }),
        },
      ],
    );
  };

  const hasTeams = counter.teams.length > 0;
  const sheet = gameModeOf(counter) === 'rounds' && hasTeams;
  const rounds = sheet ? roundsOf(counter) : [];

  return (
    <Screen>
      <KeepAwake />
      <Header
        title={counter.name}
        actions={
          <>
            {!timer && (
              <IconButton
                icon="history"
                label={t.game.history}
                onPress={() => router.push({ pathname: '/history/[id]', params: { id: counter.id } })}
              />
            )}
            <IconButton icon="dice" label={t.common.dice} onPress={() => router.push('/dice')} />
            <IconButton icon="sliders" label={t.game.settings} onPress={() => setSettingsOpen(true)} />
          </>
        }
      />

      {counter.type === 'timer' && <TimerPanel counter={counter} compact={hasTeams} />}

      {sheet && (
        <View style={styles.sheet}>
          <RoundTable
            fill
            columns={counter.teams.map(team => ({
              key: team.id,
              name: team.name,
              color: team.color,
              total: shownScore(team.score, countdownStart(counter)),
              leading: team.id === data.leaders[counter.id],
            }))}
            start={countdownStart(counter)}
            rounds={rounds.map(round => counter.teams.map(team => round[team.id] ?? null))}
            onPressColumn={setEditedTeamId}
            onPressRound={setEditedRound}
          />
        </View>
      )}

      {!sheet && (!timer || hasTeams) && (
        <TeamBoard
          counter={counter}
          leaderId={data.leaders[counter.id]}
          onPress={press}
          onMinus={minus}
          onEdit={team => setEditedTeamId(team.id)}
          onServe={team => toggleServing(counter.id, team.id)}
          onDelete={team => confirmRemoveTeam(counter.id, team)}
        />
      )}

      {hasTeams && hints && <Text style={[styles.hint, { color: p.textMuted }]}>{hintFor(counter)}</Text>}

      <View style={styles.actions}>
        {sheet && (
          <Button label={t.rounds.number(rounds.length + 1)} icon="plus" onPress={() => setEditedRound('new')} style={styles.action} />
        )}
        {/* Sur la feuille, une partie commencée laisse la place à la manche suivante ; l'ajout reste dans les réglages. */}
        {!rounds.length && (
          <Button label={t.common.team} icon="plus" variant="secondary" onPress={() => addTeam(counter.id)} style={styles.action} />
        )}
        {hasTeams && (!sheet || rounds.length > 0) && (
          <Button label={t.common.reset} icon="reset" variant="ghost" onPress={confirmReset} style={styles.action} />
        )}
        {counter.teams.length > 1 && !rounds.length && <IconButton icon="shuffle" label={t.game.draw} onPress={drawStarter} />}
      </View>

      <UndoToast counterId={counter.id} />

      <TeamSheet counterId={counter.id} team={teamById(editedTeamId)} onClose={() => setEditedTeamId(null)} />
      <ScorePadSheet
        team={teamById(padTeamId)}
        onClose={() => setPadTeamId(null)}
        onSubmit={(team, score) => {
          if (setScore(counter.id, team.id, score)) announceTarget(team);
        }}
      />
      {sheet && (
        <RoundSheet
          counter={counter}
          round={editedRound}
          onClose={() => setEditedRound(null)}
          onSubmit={(index, round) => {
            const reached = teamById(saveRound(counter.id, index, round));
            if (reached) announceTarget(reached);
          }}
        />
      )}
      <CounterSheet
        counter={counter}
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenAppSettings={() => afterSettings(() => router.push('/settings'))}
        onShare={currentResult(counter) ? () => afterSettings(shareResult) : undefined}
        onDuplicate={duplicate}
        onDelete={confirmDelete}
      />

      <ResultSheet name={counter.name} entry={shared} onClose={() => setShared(null)} />

      {celebration && (
        <Celebration
          key={celebration.key}
          message={celebration.message}
          confetti={celebration.confetti}
          onShare={celebration.result && currentResult(counter) ? shareResult : undefined}
          onDone={endCelebration}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, paddingHorizontal: 12 },
  hint: { fontSize: 12, fontWeight: '600', textAlign: 'center', paddingVertical: 6, paddingHorizontal: 12 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingBottom: 8, marginTop: 'auto' },
  action: { flex: 1 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
});
