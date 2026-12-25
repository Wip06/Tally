// Tous les textes de l'app en français. en.ts doit offrir exactement les mêmes entrées (vérifié par TypeScript).
import type { ThemeId } from '../core/shared';

export interface ThemeText {
  name: string;
  mood: string;
}

/** En français, zéro et un restent au singulier. */
const many = (count: number) => (Math.abs(count) > 1 ? 's' : '');
const counters = (count: number) => `${count} compteur${many(count)}`;
const points = (count: number) => `${count} point${many(count)}`;
const sets = (count: number) => `${count} set${many(count)}`;
const matches = (count: number) => `${count} partie${many(count)}`;
const wins = (count: number) => `${count} victoire${many(count)}`;
const games = (count: number) => `${count} jeu${count > 1 ? 'x' : ''}`;

/** « de Nous », mais « d'Eux », « d'Équipe 3 ». */
const ofName = (name: string) => (/^[aeiouyàâäéèêëîïôöùûüœ]/i.test(name.trim()) ? `d'${name}` : `de ${name}`);

export const fr = {
  count: { counters, points, sets, games, matches, wins },

  common: {
    cancel: 'Annuler',
    delete: 'Supprimer',
    done: 'Terminé',
    close: 'Fermer',
    back: 'Retour',
    name: 'Nom',
    reset: 'Réinitialiser',
    timer: 'Minuteur',
    team: 'Équipe',
    dice: 'Dés',
    durationMinutes: 'Durée (minutes)',
    noTeam: 'Aucune équipe',
  },

  /** Noms donnés à ce que l'on crée sans le nommer. */
  defaults: {
    counter: 'Compteur sans nom',
    us: 'Nous',
    them: 'Eux',
    team: (number: number) => `Équipe ${number}`,
    player: (number: number) => `Joueur ${number}`,
    unnamed: 'Sans nom',
    copyOf: (name: string) => `${name} (copie)`,
  },

  modes: { tap: 'Clic +1', manual: 'Libre', rounds: 'Manches', tennis: 'Tennis-Padel' },
  modeBadges: { tap: 'Clic', manual: 'Libre', rounds: 'Manches', tennis: 'Raquette' },

  home: {
    tagline: 'Le score de tes équipes, sans prise de tête.',
    appSettings: "Réglages de l'app",
    newCounter: 'Nouveau compteur',
    empty: "Aucun compteur pour l'instant",
    createFirst: 'Créer mon premier compteur',
    deleteNamed: (name: string) => `Supprimer ${name}`,
  },

  confirmDelete: {
    timerTitle: 'Supprimer le minuteur',
    counterTitle: 'Supprimer le compteur',
    timer: (name: string) => `Supprimer le minuteur "${name}" ?`,
    counter: (name: string) => `Supprimer le compteur "${name}" et toutes ses équipes ?`,
    teamTitle: "Supprimer l'équipe",
    team: (name: string) => `Supprimer l'équipe "${name}" ?`,
  },

  newCounter: {
    title: 'Nouveau',
    type: 'Type',
    scoreCounter: 'Compteur de score',
    placeholder: 'Ex : Pétanque',
    create: 'Créer',
  },

  games: {
    title: 'Jeu',
    none: 'Autre',
    noneHint: 'Deux équipes, +1 à chaque toucher. Tout se change ensuite dans les réglages.',
    names: {
      belote: 'Belote',
      tarot: 'Tarot',
      petanque: 'Pétanque',
      darts: 'Fléchettes',
      tennis: 'Tennis, padel',
      rummy: 'Rami',
      tenThousand: '10 000',
      hearts: 'Dame de pique',
    },
    teams: (count: number) => `${count} équipes`,
    players: (count: number) => `${count} joueurs`,
    countdown: 'décompte jusqu’à 0',
    lowest: 'le plus petit score gagne',
    create: 'Nouveau modèle',
    options: 'Options du modèle',
    longPressHint: 'Appui long sur un jeu pour le modifier, le supprimer ou le masquer.',
    hide: 'Masquer',
    hideMessage: 'Tu pourras réafficher ce jeu depuis les réglages.',
    hiddenTitle: 'Jeux masqués',
    hiddenHint: 'Ils ne sont plus proposés à la création d’un compteur.',
    show: (name: string) => `Réafficher ${name}`,
  },

  gameForm: {
    newTitle: 'Nouveau modèle de jeu',
    editTitle: 'Modifier le modèle',
    name: 'Nom du jeu',
    placeholder: 'Ex : Président',
    nameRequired: 'Donne un nom à ton modèle.',
    mode: 'Mode de score',
    who: 'Qui joue ?',
    players: 'Joueurs',
    teams: 'Équipes',
    fewer: 'Un de moins',
    more: 'Un de plus',
    edit: 'Modifier',
    save: 'Enregistrer le modèle',
    deleteTitle: 'Supprimer le modèle',
    deleteMessage: (name: string) => `Supprimer le modèle "${name}" ? Les compteurs déjà créés avec lui ne changent pas.`,
  },

  counterSettings: {
    timerTitle: 'Réglages du minuteur',
    counterTitle: 'Réglages du compteur',
    mode: 'Mode de score',
    teamMode: 'Mode de score des équipes',
    step: 'Points par toucher',
    lowestWins: 'Le plus petit score gagne',
    lowestWinsHint: 'Pour les jeux où il faut marquer le moins possible.',
    limit: 'Score limite (fin de partie)',
    countdown: 'Décompte',
    countdownHint: 'Partir du score choisi et descendre à 0 pile, comme aux fléchettes. Une manche qui dépasse ne compte pas.',
    start: 'Score de départ',
    target: 'Objectif de score',
    none: 'Aucun',
    addTeam: 'Ajouter une équipe',
    duplicate: 'Dupliquer',
    appSettings: "Réglages de l'app…",
  },

  game: {
    history: 'Historique des parties',
    settings: 'Réglages',
    draw: 'Tirer au sort qui commence',
    starts: (name: string) => `${name} commence !`,
    timeUp: 'Temps écoulé !',
    missingTitle: 'Introuvable',
    missing: "Ce compteur n'existe plus.",
    home: "Retour à l'accueil",
    resetTimerConfirm: 'Réinitialiser tous les scores ?',
    resetConfirm: 'Réinitialiser tous les scores de ce compteur ?',
    emptyBoard: 'Aucune équipe. Ajoute-en une pour commencer !',
    hintSwipeLeft: 'Glisser à gauche : supprimer',
    hintEnter: 'Toucher : saisir le score',
    hintPoint: 'Toucher : point',
    hintTap: (step: number) => `Toucher : +${step}`,
    hintMinusButton: (step: number) => `Bouton −${step} pour corriger`,
    hintSwipeDown: (step: number) => `Glisser en bas : −${step}`,
  },

  zone: {
    winner: 'GAGNANT',
    leader: 'EN TÊTE',
    edit: (name: string) => `Modifier l'équipe ${name}`,
    serve: 'Service',
    serving: (name: string) => `${name} au service`,
    opensPad: 'Ouvre la saisie du score',
    adds: (step: number) => `Ajoute ${points(step)}`,
    removes: (step: number) => `Retirer ${points(step)}`,
    removesFrom: (step: number, name: string) => `Retirer ${points(step)} à ${name}`,
  },

  team: {
    usual: 'Joueurs habituels',
    pickName: (name: string) => `Choisir ${name}`,
    color: 'Couleur',
    pickColor: (color: string) => `Choisir la couleur ${color}`,
    colorCode: 'Code couleur',
    otherColor: 'Autre couleur…',
  },

  pad: {
    erase: 'Effacer',
    placeholder: 'Nouveau score, ou +  −  × pour calculer',
    confirm: 'Valider',
  },

  rounds: {
    number: (number: number) => `Manche ${number}`,
    correct: (number: number) => `Corriger la manche ${number}`,
    delete: 'Supprimer la manche',
    hintStart: 'Ajoute une manche pour commencer',
    hintCorrect: 'Toucher une manche pour la corriger',
    sum: (sum: string) => `Somme de la manche : ${sum}`,
    total: (total: string) => `total ${total}`,
    next: 'Équipe suivante',
    sign: 'Changer le signe',
    toEnter: 'à saisir',
    left: (left: string) => `reste ${left}`,
    bust: 'dépassé',
  },

  share: {
    title: 'Partager le résultat',
    action: 'Partager',
    send: 'Partager l’image',
    ranking: 'Classement',
    withRounds: 'Avec les manches',
    tooLong: (max: number) => `Le détail des manches tient sur l'image jusqu'à ${max} manches et 8 colonnes.`,
    victory: 'Victoire',
    tie: 'Égalité',
    left: 'reste',
    tagline: 'Compteur de points',
    rounds: (count: number) => `${count} manche${count > 1 ? 's' : ''}`,
    description: (name: string, scores: string[]) => `Résultat de ${name} : ${scores.join(', ')}`,
  },

  darts: {
    board: 'Cible de fléchettes',
    boardHint: 'Avec VoiceOver, choisis plutôt « Clavier » pour saisir le total.',
    target: 'Cible',
    keypad: 'Clavier',
    remove: 'Retirer la dernière fléchette',
    dart: (number: number, label: string) => `Fléchette ${number} : ${label}`,
    toThrow: 'à lancer',
  },

  undo: {
    roundAdded: (number: number) => `Manche ${number} ajoutée`,
    roundEdited: (number: number) => `Manche ${number} corrigée`,
    roundDeleted: (number: number) => `Manche ${number} supprimée`,
    action: 'Annuler',
    point: (name: string) => `Point pour ${name}`,
    added: (step: number, name: string) => `+${step} pour ${name}`,
    removed: (step: number, name: string) => `-${step} pour ${name}`,
    removedPoint: (name: string) => `-1 point pour ${name}`,
    edited: (name: string) => `Score de ${name} modifié`,
    reset: 'Scores réinitialisés',
  },

  target: {
    zero: (name: string) => `${name} arrive à 0 !`,
    reached: (name: string) => `${name} atteint l'objectif !`,
    limit: (name: string, winners: string[]) =>
      `${name} atteint la limite : ${winners.join(' et ')} ${winners.length > 1 ? 'gagnent' : 'gagne'} !`,
  },

  timer: {
    start: 'Démarrer',
    pause: 'Pause',
    startLabel: (clock: string) => `Démarrer, ${clock} restantes`,
    pauseLabel: (clock: string) => `Mettre en pause, ${clock} restantes`,
  },

  history: {
    detailHint: 'Voir le détail de la partie',
    empty: "Aucune partie terminée pour l'instant. Termine une partie et réinitialise les scores pour l'enregistrer ici.",
    standings: (count: number) => `Palmarès · ${matches(count)}`,
    standing: (name: string, won: number, played: number) => `${name} : ${wins(won)} sur ${matches(played)}`,
    missing: 'Partie introuvable',
    target: (score: number) => `Objectif ${score}`,
    countdown: (start: number) => `De ${start} à 0`,
    underMinute: "moins d'une minute",
    rank: (rank: number) => (rank === 1 ? '1er' : `${rank}e`),
    tie: (names: string[]) => `Égalité entre ${names.join(' et ')}`,
    wonAlone: (name: string) => `Victoire ${ofName(name)}`,
    wonBy: (name: string, lead: number, tennis: boolean) =>
      `Victoire ${ofName(name)} avec ${tennis ? sets(lead) : points(lead)} d'avance`,
    wonOnGames: (name: string) => `Victoire ${ofName(name)} aux jeux`,
  },

  diceScreen: {
    clear: 'Retirer tous les dés',
    pickOne: 'Choisis au moins un dé ci-dessous',
    stopShaking: 'Arrête de secouer pour voir le résultat',
    shake: 'Secoue le téléphone',
    hold: 'Maintiens « Lancer »',
    keep: 'Touche un dé pour le garder',
    before: (rolls: string) => `Avant : ${rolls}`,
    roll: 'Lancer',
    rerollOthers: 'Relancer les autres',
    showPicker: 'Choisir les dés',
    hidePicker: 'Masquer le choix des dés',
    add: (label: string) => `Ajouter ${label}`,
    addHint: (description: string) => `${description}. Appui long pour en retirer un.`,
    die: (label: string, result: string, held: boolean) => `${label} : ${result}${held ? ', gardé' : ''}`,
    dieHint: 'Toucher pour garder ou libérer, appui long pour retirer',
  },

  /** Libellés, faces et descriptions des dés. Les marques ne peuvent utiliser que les lettres de glyphs.ts. */
  dice: {
    d6: 'Dé classique',
    d4: 'Dé à 4 faces',
    d8: 'Dé à 8 faces',
    d10: 'Dé à 10 faces',
    d12: 'Dé à 12 faces',
    d20: 'Dé à 20 faces',
    d100: 'Dizaines, de 00 à 90',
    d3: 'Dé à 3 valeurs',
    coinLabel: 'Pièce',
    coin: 'Pile ou face',
    tails: { name: 'Pile', mark: 'P' },
    heads: { name: 'Face', mark: 'F' },
    fudge: 'Plus, rien ou moins',
    poker: '9, 10, J, Q, K, A',
    yesNoLabel: 'Oui/Non',
    yesNo: 'Pour trancher',
    yes: 'OUI',
    no: 'NON',
    colorsLabel: 'Couleurs',
    colors: 'Dé de couleurs',
    colorNames: ['Rouge', 'Orange', 'Jaune', 'Vert', 'Bleu', 'Violet'],
  },

  settings: {
    title: 'Réglages',
    rate: 'Noter +1 sur l’App Store',
    version: (version: string) => `Version ${version}`,
    theme: 'Thème',
    themeHint: "S'applique tout de suite à toute l'application, et reste enregistré sur cet appareil.",
    themeMood: (name: string, mood: string) => `${name} : ${mood}`,
    preferences: 'Préférences',
    haptics: 'Vibrations',
    keepAwake: 'Écran toujours allumé',
    keepAwakeHint: 'Pendant une partie et aux dés.',
    shakeToRoll: 'Secouer pour lancer les dés',
    faceToFace: 'Face à face',
    faceToFaceHint: "À deux équipes, la zone du haut est tournée vers l'adversaire.",
    confetti: 'Confettis',
    effects: 'Effets animés',
    effectsHint: 'Désactive-les pour économiser la batterie : le décor reste, sans bouger.',
    backdrop: 'Décor de fond',
    backdropHint: 'Le motif du thème derrière les écrans.',
    hints: "Aide à l'écran",
    hintsHint: 'Le rappel des gestes sous le tableau.',
  },

  premium: {
    title: '+1 Premium',
    badge: 'Premium',
    freeThemes: 'Gratuits',
    locked: 'verrouillé',
    lead: 'Un décor animé derrière chaque écran et un habillage sur les zones : le thème se voit aussi pendant la partie.',
    perks: [
      '17 thèmes vivants, qui réagissent au toucher : Soie, Kintsugi, Aurore, Village, Tokyo, Manga et bien d’autres.',
      'Un seul achat, pour toujours. Pas d’abonnement.',
      'À retrouver sur tes autres appareils avec « Restaurer mes achats ».',
      'Avec cet achat, tu soutiens aussi mon travail sur +1.',
    ],
    buy: (price: string) => `Débloquer pour ${price}`,
    buying: 'Achat en cours…',
    restore: 'Restaurer mes achats',
    restoring: 'Restauration…',
    unavailable: 'L’achat n’est pas disponible pour le moment. Vérifie ta connexion.',
    retry: 'Réessayer',
    ownedTitle: 'Premium débloqué',
    owned: 'Merci de soutenir mon travail ! Tous les thèmes sont à toi.',
    useTheme: (name: string) => `Utiliser ${name}`,
    notice: {
      pending: 'Achat en attente de validation. Le premium s’activera dès qu’il sera confirmé.',
      restored: 'Achat retrouvé. Merci !',
      nothingToRestore: 'Aucun achat à restaurer sur ce compte.',
      failed: 'L’opération a échoué. Vérifie ta connexion et réessaie.',
    },
    settingsHint: 'Les thèmes premium, en un seul achat.',
    discover: 'Découvrir +1 Premium',
  },

  backup: {
    title: 'Sauvegarde',
    explanation:
      "Tes compteurs et ton historique ne sont enregistrés que sur cet appareil. Copie une sauvegarde pour les garder en lieu sûr, ou pour les retrouver sur un autre téléphone.",
    copy: 'Copier une sauvegarde',
    share: 'Partager…',
    restoreOpen: 'Restaurer une sauvegarde…',
    field: 'Colle ta sauvegarde ici',
    paste: 'Coller depuis le presse-papiers',
    restore: 'Restaurer',
    copied: (count: number) =>
      `Sauvegarde copiée (${counters(count)}). Colle-la dans « Restaurer » sur l'autre appareil, ou dans tes notes pour la garder.`,
    copyFailed: 'Copie impossible. Utilise « Partager » à la place.',
    shareFailed: 'Partage impossible.',
    restoredTitle: 'Sauvegarde restaurée',
    restored: (count: number) => `${counters(count)}, historique compris.`,
    replaceTitle: 'Restaurer la sauvegarde',
    replace: (current: number, incoming: number) =>
      `Remplacer tes ${counters(current)} actuels par les ${incoming} de la sauvegarde ?`,
    replaceAction: 'Remplacer',
    // Erreurs de lecture. Elles remplacent les messages du code partagé, qui portent le nom du site (voir backupError).
    errorEmpty: "Colle d'abord une sauvegarde dans le champ.",
    errorNewer: "Cette sauvegarde vient d'une version plus récente de +1. Mets l'app à jour, puis réessaie.",
    errorInvalid: "Ce texte n'est pas une sauvegarde de +1. Copie-la à nouveau depuis l'autre appareil, en entier.",
  },

  /** Vide en français : les noms de thèmes du code partagé le sont déjà. */
  themes: {} as Partial<Record<ThemeId, ThemeText>>,
};

export type Messages = typeof fr;
