// English texts. Same entries as fr.ts: TypeScript rejects a missing one.
import type { ThemeId } from '../../../src/themes';
import type { Messages, ThemeText } from './fr';

/** In English only one stays singular. */
const many = (count: number) => (Math.abs(count) === 1 ? '' : 's');
const counters = (count: number) => `${count} counter${many(count)}`;
const points = (count: number) => `${count} point${many(count)}`;
const sets = (count: number) => `${count} set${many(count)}`;
const matches = (count: number) => `${count} match${Math.abs(count) === 1 ? '' : 'es'}`;
const wins = (count: number) => `${count} win${many(count)}`;
const games = (count: number) => `${count} game${many(count)}`;

const ordinal = (rank: number) => {
  const teens = rank % 100 >= 11 && rank % 100 <= 13;
  const suffix = teens ? 'th' : (['th', 'st', 'nd', 'rd'][rank % 10] ?? 'th');
  return `${rank}${suffix}`;
};

const themes: Record<ThemeId, ThemeText> = {
  frappe: { name: 'Frappé', mood: 'The original theme, soft pastels.' },
  feutre: { name: 'Felt', mood: 'The green cloth of a card table.' },
  terrain: { name: 'Court', mood: 'A court in broad daylight. Light theme.' },
  arcade: { name: 'Arcade', mood: 'Neon lights in a dark room.' },
  braise: { name: 'Embers', mood: 'An evening by the fire.' },
  carnet: { name: 'Notebook', mood: 'The score sheet, in blue ink. Light theme.' },
  contraste: { name: 'Contrast', mood: 'Readable from afar, colorblind-friendly.' },
  ardoise: { name: 'Slate', mood: 'Chalk on a blackboard.' },
  provence: { name: 'Provence', mood: 'A game in the shade of plane trees. Light theme.' },
  lagon: { name: 'Lagoon', mood: 'Turquoise water and coral.' },
  sakura: { name: 'Sakura', mood: 'Cherry trees in bloom. Light theme.' },
  cosmos: { name: 'Cosmos', mood: 'A starry night, far from city lights.' },
};

export const en: Messages = {
  count: { counters, points, sets, games, matches, wins },

  common: {
    cancel: 'Cancel',
    delete: 'Delete',
    done: 'Done',
    close: 'Close',
    back: 'Back',
    name: 'Name',
    reset: 'Reset',
    timer: 'Timer',
    team: 'Team',
    dice: 'Dice',
    durationMinutes: 'Duration (minutes)',
    noTeam: 'No team',
  },

  defaults: {
    counter: 'Untitled counter',
    us: 'Us',
    them: 'Them',
    team: number => `Team ${number}`,
    player: number => `Player ${number}`,
    unnamed: 'Unnamed',
    copyOf: name => `${name} (copy)`,
  },

  modes: { tap: 'Tap +1', manual: 'Free', rounds: 'Rounds', tennis: 'Tennis-Padel' },
  modeBadges: { tap: 'Tap', manual: 'Free', rounds: 'Rounds', tennis: 'Racket' },

  home: {
    tagline: 'Keep score without the fuss.',
    appSettings: 'App settings',
    newCounter: 'New counter',
    empty: 'No counter yet',
    createFirst: 'Create my first counter',
    deleteNamed: name => `Delete ${name}`,
  },

  confirmDelete: {
    timerTitle: 'Delete timer',
    counterTitle: 'Delete counter',
    timer: name => `Delete the timer "${name}"?`,
    counter: name => `Delete the counter "${name}" and all its teams?`,
    teamTitle: 'Delete team',
    team: name => `Delete the team "${name}"?`,
  },

  newCounter: {
    title: 'New',
    type: 'Type',
    scoreCounter: 'Score counter',
    placeholder: 'E.g. Padel',
    create: 'Create',
  },

  games: {
    title: 'Game',
    none: 'Other',
    noneHint: 'Two teams, +1 per tap. Everything can be changed later in the settings.',
    names: {
      belote: 'Belote',
      tarot: 'French tarot',
      petanque: 'Pétanque',
      darts: 'Darts',
      tennis: 'Tennis, padel',
      rummy: 'Rummy',
      tenThousand: '10,000',
      hearts: 'Hearts',
    },
    teams: count => `${count} teams`,
    players: count => `${count} players`,
    countdown: 'count down to 0',
    lowest: 'lowest score wins',
    create: 'New template',
  },

  gameForm: {
    newTitle: 'New game template',
    editTitle: 'Edit template',
    name: 'Game name',
    placeholder: 'E.g. Cornhole',
    nameRequired: 'Give your template a name.',
    mode: 'Scoring mode',
    who: 'Who is playing?',
    players: 'Players',
    teams: 'Teams',
    fewer: 'One fewer',
    more: 'One more',
    save: 'Save template',
    deleteTitle: 'Delete template',
    deleteMessage: name => `Delete the template "${name}"? Counters already created with it will not change.`,
  },

  counterSettings: {
    timerTitle: 'Timer settings',
    counterTitle: 'Counter settings',
    mode: 'Scoring mode',
    teamMode: 'Team scoring mode',
    step: 'Points per tap',
    lowestWins: 'Lowest score wins',
    lowestWinsHint: 'For games where you want as few points as possible.',
    limit: 'Score limit (ends the game)',
    countdown: 'Count down',
    countdownHint: 'Start from the chosen score and reach exactly 0, as in darts. A round that goes past it does not count.',
    start: 'Starting score',
    target: 'Target score',
    none: 'None',
    addTeam: 'Add a team',
    duplicate: 'Duplicate',
    appSettings: 'App settings…',
  },

  game: {
    history: 'Match history',
    settings: 'Settings',
    draw: 'Draw who starts',
    starts: name => `${name} to start!`,
    timeUp: 'Time is up!',
    missingTitle: 'Not found',
    missing: 'This counter no longer exists.',
    home: 'Back to home',
    resetTimerConfirm: 'Reset all scores?',
    resetConfirm: 'Reset all scores of this counter?',
    emptyBoard: 'No team. Add one to get started!',
    hintSwipeLeft: 'Swipe left: delete',
    hintEnter: 'Tap: enter the score',
    hintPoint: 'Tap: point',
    hintTap: step => `Tap: +${step}`,
    hintMinusButton: step => `−${step} button to correct`,
    hintSwipeDown: step => `Swipe down: −${step}`,
  },

  zone: {
    winner: 'WINNER',
    leader: 'LEADING',
    edit: name => `Edit team ${name}`,
    serve: 'Serve',
    serving: name => `${name} serving`,
    opensPad: 'Opens the score keypad',
    adds: step => `Adds ${points(step)}`,
    removes: step => `Remove ${points(step)}`,
    removesFrom: (step, name) => `Remove ${points(step)} from ${name}`,
  },

  team: {
    usual: 'Usual players',
    pickName: name => `Pick ${name}`,
    color: 'Color',
    pickColor: color => `Pick color ${color}`,
    colorCode: 'Color code',
    otherColor: 'Other color…',
  },

  pad: {
    erase: 'Erase',
    placeholder: 'New score, or +  −  × to calculate',
    confirm: 'Confirm',
  },

  rounds: {
    number: number => `Round ${number}`,
    correct: number => `Correct round ${number}`,
    delete: 'Delete the round',
    hintStart: 'Add a round to get started',
    hintCorrect: 'Tap a round to correct it',
    sum: sum => `Round sum: ${sum}`,
    total: total => `total ${total}`,
    next: 'Next team',
    sign: 'Change the sign',
    toEnter: 'to enter',
    left: left => `${left} left`,
    bust: 'bust',
  },

  share: {
    title: 'Share the result',
    action: 'Share',
    send: 'Share image',
    ranking: 'Ranking',
    withRounds: 'With rounds',
    tooLong: max => `Round details fit on the image up to ${max} rounds and 8 columns.`,
    victory: 'Winner',
    tie: 'Tie',
    left: 'left',
    tagline: 'Score counter',
    rounds: count => `${count} round${count === 1 ? '' : 's'}`,
    description: (name, scores) => `${name} result: ${scores.join(', ')}`,
  },

  darts: {
    board: 'Dartboard',
    boardHint: 'With VoiceOver, choose "Keypad" to enter the total instead.',
    target: 'Board',
    keypad: 'Keypad',
    remove: 'Remove the last dart',
    dart: (number, label) => `Dart ${number}: ${label}`,
    toThrow: 'to throw',
  },

  undo: {
    roundAdded: number => `Round ${number} added`,
    roundEdited: number => `Round ${number} corrected`,
    roundDeleted: number => `Round ${number} deleted`,
    action: 'Undo',
    point: name => `Point for ${name}`,
    added: (step, name) => `+${step} for ${name}`,
    removed: (step, name) => `-${step} for ${name}`,
    removedPoint: name => `-1 point for ${name}`,
    edited: name => `Score changed: ${name}`,
    reset: 'Scores reset',
  },

  // The team may be "Us" or "Them": these sentences avoid verbs that would have to agree with it.
  target: {
    zero: name => `${name} reached 0!`,
    reached: name => `${name} reached the target!`,
    limit: (name, winners) => `${name} hit the limit. ${winners.length > 1 ? 'Winners' : 'Winner'}: ${winners.join(' and ')}!`,
  },

  timer: {
    start: 'Start',
    pause: 'Pause',
    startLabel: clock => `Start, ${clock} left`,
    pauseLabel: clock => `Pause, ${clock} left`,
  },

  history: {
    detailHint: 'See the match details',
    empty: 'No finished match yet. Finish a game and reset the scores to save it here.',
    standings: count => `Standings · ${matches(count)}`,
    standing: (name, won, played) => `${name}: ${wins(won)} out of ${matches(played)}`,
    missing: 'Match not found',
    target: score => `Target ${score}`,
    countdown: start => `From ${start} to 0`,
    underMinute: 'less than a minute',
    rank: ordinal,
    tie: names => `Tie between ${names.join(' and ')}`,
    wonAlone: name => `Winner: ${name}`,
    wonBy: (name, lead, tennis) => `Winner: ${name}, by ${tennis ? sets(lead) : points(lead)}`,
    wonOnGames: name => `Winner: ${name}, on games`,
  },

  diceScreen: {
    clear: 'Remove all dice',
    pickOne: 'Pick at least one die below',
    stopShaking: 'Stop shaking to see the result',
    shake: 'Shake the phone',
    hold: 'Hold “Roll”',
    keep: 'Tap a die to keep it',
    before: rolls => `Before: ${rolls}`,
    roll: 'Roll',
    rerollOthers: 'Reroll the others',
    showPicker: 'Choose dice',
    hidePicker: 'Hide the dice selection',
    add: label => `Add ${label}`,
    addHint: description => `${description}. Long press to remove one.`,
    die: (label, result, held) => `${label}: ${result}${held ? ', kept' : ''}`,
    dieHint: 'Tap to keep or release, long press to remove',
  },

  dice: {
    d6: 'Classic die',
    d4: '4-sided die',
    d8: '8-sided die',
    d10: '10-sided die',
    d12: '12-sided die',
    d20: '20-sided die',
    d100: 'Tens, from 00 to 90',
    d3: '3-value die',
    coinLabel: 'Coin',
    coin: 'Heads or tails',
    tails: { name: 'Tails', mark: 'T' },
    heads: { name: 'Heads', mark: 'H' },
    fudge: 'Plus, blank or minus',
    poker: '9, 10, J, Q, K, A',
    yesNoLabel: 'Yes/No',
    yesNo: 'To settle it',
    yes: 'YES',
    no: 'NO',
    colorsLabel: 'Colors',
    colors: 'Color die',
    colorNames: ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple'],
  },

  settings: {
    title: 'Settings',
    rate: 'Rate +1 on the App Store',
    version: version => `Version ${version}`,
    theme: 'Theme',
    themeHint: 'Applies to the whole app right away, and stays saved on this device.',
    themeMood: (name, mood) => `${name}: ${mood}`,
    preferences: 'Preferences',
    haptics: 'Vibration',
    keepAwake: 'Keep screen on',
    keepAwakeHint: 'During a game and on the dice screen.',
    shakeToRoll: 'Shake to roll the dice',
    faceToFace: 'Face to face',
    faceToFaceHint: 'With two teams, the top area is turned toward your opponent.',
    confetti: 'Confetti',
    backdrop: 'Background art',
    backdropHint: 'The theme pattern behind the screens.',
    hints: 'On-screen help',
    hintsHint: 'The gesture reminder under the board.',
  },

  premium: {
    title: '+1 Premium',
    badge: 'Premium',
    freeThemes: 'Free',
    locked: 'locked',
    lead: 'An animated scene behind every screen and a finish on the team areas: the theme shows during the game too.',
    perks: [
      'The 8 premium themes: Felt, Court, Arcade, Embers, Provence, Lagoon, Sakura and Cosmos.',
      'One purchase, for good. No subscription.',
      'Get it back on your other devices with “Restore purchases”.',
    ],
    buy: price => `Unlock for ${price}`,
    buying: 'Purchasing…',
    restore: 'Restore purchases',
    restoring: 'Restoring…',
    unavailable: 'The purchase is not available right now. Check your connection.',
    retry: 'Try again',
    ownedTitle: 'Premium unlocked',
    owned: 'Thank you! Every theme is yours.',
    useTheme: name => `Use ${name}`,
    notice: {
      pending: 'Purchase waiting for approval. Premium turns on as soon as it is confirmed.',
      restored: 'Purchase found. Thank you!',
      nothingToRestore: 'No purchase to restore on this account.',
      failed: 'That did not work. Check your connection and try again.',
    },
    settingsHint: 'The premium themes, in a single purchase.',
    discover: 'Discover +1 Premium',
  },

  backup: {
    title: 'Backup',
    explanation:
      'Your counters and history are saved on this device only. The backup is the same as on the website: copy it from one to restore it in the other.',
    copy: 'Copy a backup',
    share: 'Share…',
    restoreOpen: 'Restore a backup…',
    field: 'Paste your backup here',
    paste: 'Paste from clipboard',
    restore: 'Restore',
    copied: count => `Backup copied (${counters(count)}). Paste it into “Restore” in the other app, or into your notes to keep it.`,
    copyFailed: 'Could not copy. Use “Share” instead.',
    shareFailed: 'Could not share.',
    restoredTitle: 'Backup restored',
    restored: count => `${counters(count)}, history included.`,
    replaceTitle: 'Restore backup',
    replace: (current, incoming) => `Replace your current ${counters(current)} with the ${incoming} from the backup?`,
    replaceAction: 'Replace',
    errorEmpty: 'First paste a backup into the field.',
    errorNewer: 'This backup comes from a newer version of +1. Update the app, then try again.',
    errorInvalid: 'This text is not a +1 backup. Copy it again from the other app, in full.',
  },

  themes,
};
