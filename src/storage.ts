const BEST_KEY = '2048_best_score';

export function loadBestScore(): number {
  try {
    return parseInt(localStorage.getItem(BEST_KEY) ?? '0', 10);
  } catch {
    return 0;
  }
}

export function saveBestScore(score: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // ignore storage errors
  }
}
