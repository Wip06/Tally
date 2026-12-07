import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { MAX_TILES } from '../../core/board';
import { stepOf, targetMessage } from '../../core/options';
import type { Counter, Team } from '../../core/shared';
import {
  addTeam,
  duplicateCounter,
  getAppData,
  removeCounter,
  removePoint,
  resetMatch,
  scorePoint,
  setScore,
  setServing,
  toggleServing,
  useAppData,
} from '../../state/appData';
import { onCountdownFinish } from '../../state/countdown';
import { usePrefs } from '../../state/prefs';
import { dismissUndo } from '../../state/undo';
import { Button, IconButton } from '../../ui/Button';
import { Celebration } from '../../ui/Celebration';
import { confirmRemoveTeam } from '../../ui/confirmRemoveTeam';
import { CounterSheet } from '../../ui/CounterSheet';
import { haptic } from '../../ui/haptics';
import { KeepAwake } from '../../ui/KeepAwake';
import { Header, Screen } from '../../ui/Screen';
import { ScorePadSheet } from '../../ui/ScorePadSheet';
import { TeamBoard } from '../../ui/TeamBoard';
import { TeamSheet } from '../../ui/TeamSheet';
import { TimerPanel } from '../../ui/TimerPanel';
import { UndoToast } from '../../ui/UndoToast';
import { usePalette } from '../../ui/theme';

/** Durée de fermeture d'un panneau avant de naviguer (iOS refuse deux transitions à la fois). */
const SHEET_CLOSE_MS = 350;

function hintFor(counter: Counter): string {
  const remove = 'Glisser à gauche : supprimer';
  if (counter.mode === 'manual') return `Toucher : saisir le score · ${remove}`;
  const step = stepOf(counter);
  const tap = counter.mode === 'tennis' ? 'Toucher : point' : `Toucher : +${step}`;
  const minus = counter.teams.length > MAX_TILES ? `Bouton −${step} pour corriger` : `Glisser en bas : −${step}`;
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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [celebration, setCelebration] = useState<{ key: number; message: string; confetti: boolean } | null>(null);
  const pending = useRef<ReturnType<typeof setTimeout>>(undefined);

  const celebrate = useCallback(
    (message: string, confetti = true) => setCelebration({ key: Date.now(), message, confetti }),
    [],
  );
  const endCelebration = useCallback(() => setCelebration(null), []);

  // « Annuler » ne concerne que l'écran où l'action a eu lieu.
  useEffect(
    () => () => {
      clearTimeout(pending.current);
      dismissUndo();
    },
    [],
  );

  useFocusEffect(
    useCallback(
      () =>
        onCountdownFinish(finishedId => {
          if (finishedId === id) celebrate('Temps écoulé !');
        }),
      [id, celebrate],
    ),
  );

  if (!counter) {
    return (
      <Screen>
        <Header title="Introuvable" />
        <View style={styles.missing}>
          <Text style={{ color: p.textMuted }}>Ce compteur n'existe plus.</Text>
          <Button label="Retour à l'accueil" onPress={() => router.dismissTo('/')} />
        </View>
      </Screen>
    );
  }

  const timer = counter.type === 'timer';
  const teamById = (teamId: string | null) => counter.teams.find(t => t.id === teamId) ?? null;

  // Le message dépend des scores à jour, pas de ceux du dernier rendu.
  const announceTarget = (team: Team) => {
    const current = getAppData().counters.find(c => c.id === counter.id) ?? counter;
    celebrate(targetMessage(current, team));
  };

  const drawStarter = () => {
    const team = counter.teams[Math.floor(Math.random() * counter.teams.length)];
    if (counter.mode === 'tennis') setServing(counter.id, team.id);
    celebrate(`${team.name} commence !`, false);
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

  const confirmReset = () => {
    Alert.alert('Réinitialiser', timer ? 'Réinitialiser tous les scores ?' : 'Réinitialiser tous les scores de ce compteur ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Réinitialiser', style: 'destructive', onPress: () => resetMatch(counter.id) },
    ]);
  };

  const afterSettings = (action: () => void) => {
    setSettingsOpen(false);
    pending.current = setTimeout(action, SHEET_CLOSE_MS);
  };

  const confirmDelete = () => {
    Alert.alert(
      timer ? 'Supprimer le minuteur' : 'Supprimer le compteur',
      timer ? `Supprimer le minuteur "${counter.name}" ?` : `Supprimer le compteur "${counter.name}" et toutes ses équipes ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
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
                label="Historique des parties"
                onPress={() => router.push({ pathname: '/history/[id]', params: { id: counter.id } })}
              />
            )}
            <IconButton icon="dice" label="Dés" onPress={() => router.push('/dice')} />
            <IconButton icon="sliders" label="Réglages" onPress={() => setSettingsOpen(true)} />
          </>
        }
      />

      {counter.type === 'timer' && <TimerPanel counter={counter} compact={hasTeams} />}

      {(!timer || hasTeams) && (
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
        <Button label="Équipe" icon="plus" variant="secondary" onPress={() => addTeam(counter.id)} style={styles.action} />
        {hasTeams && (
          <Button label="Réinitialiser" icon="reset" variant="ghost" onPress={confirmReset} style={styles.action} />
        )}
        {counter.teams.length > 1 && <IconButton icon="shuffle" label="Tirer au sort qui commence" onPress={drawStarter} />}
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
      <CounterSheet
        counter={counter}
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenAppSettings={() => afterSettings(() => router.push('/settings'))}
        onDuplicate={duplicate}
        onDelete={confirmDelete}
      />

      {celebration && (
        <Celebration
          key={celebration.key}
          message={celebration.message}
          confetti={celebration.confetti}
          onDone={endCelebration}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: 12, fontWeight: '600', textAlign: 'center', paddingVertical: 6, paddingHorizontal: 12 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingBottom: 8, marginTop: 'auto' },
  action: { flex: 1 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
});
