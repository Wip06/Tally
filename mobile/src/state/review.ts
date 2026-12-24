/** Demande d'avis App Store : fenêtre officielle, une fois par version, après quelques parties terminées. */
import Constants from 'expo-constants';
import * as StoreReview from 'expo-store-review';

// Installe localStorage avant la première lecture.
import '../core/shared';

/** Nombre de parties enregistrées avant de demander un avis. */
export const REVIEW_AFTER_MATCHES = 3;

const STORAGE_KEY = 'tally-mobile-review-v1';

interface ReviewState {
  matches: number;
  askedVersion: string | null;
}

function load(): ReviewState {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<ReviewState> | null;
    return {
      matches: typeof stored?.matches === 'number' ? stored.matches : 0,
      askedVersion: typeof stored?.askedVersion === 'string' ? stored.askedVersion : null,
    };
  } catch {
    return { matches: 0, askedVersion: null };
  }
}

function save(state: ReviewState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function countFinishedMatch(): void {
  const state = load();
  save({ ...state, matches: state.matches + 1 });
}

/** Apple décide ensuite d'afficher ou non la fenêtre (trois fois par an au plus). */
export async function askForReviewIfDue(): Promise<void> {
  const version = Constants.expoConfig?.version ?? '';
  const state = load();
  if (state.matches < REVIEW_AFTER_MATCHES || state.askedVersion === version) return;
  try {
    if (!(await StoreReview.isAvailableAsync())) return;
    save({ ...load(), askedVersion: version });
    await StoreReview.requestReview();
  } catch (e) {
    console.warn("Demande d'avis impossible.", e);
  }
}
