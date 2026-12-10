import type { Flashcard, SM2Rating } from "@/types";

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDaysISO(baseDateISO: string, days: number): string {
  const [y, m, d] = baseDateISO.split("-").map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export interface SM2Result {
  repetitions: number;
  interval: number;
  easeFactor: number;
  nextReviewDate: string;
  lapses: number;
}

/**
 * SuperMemo 2 (SM-2) algorithm tailored for 4-button review:
 * 0 = Errei (Again)
 * 2 = Difícil (Hard)
 * 4 = Bom (Good)
 * 5 = Fácil (Easy)
 */
export function calculateSM2(
  card: Pick<Flashcard, "repetitions" | "interval" | "easeFactor" | "lapses">,
  rating: SM2Rating,
  todayISO: string = getTodayISO()
): SM2Result {
  // Map 4 buttons to SM-2 quality scale (0-5)
  const quality = rating;
  let { repetitions, interval, easeFactor, lapses } = card;

  if (quality < 3) {
    if (quality === 0) {
      // Again: reset streak
      repetitions = 0;
      interval = 1;
      lapses += 1;
    } else {
      // Hard (quality 2): keep progress gently, shorter interval
      repetitions = Math.max(1, repetitions);
      interval = interval <= 1 ? 1 : Math.max(1, Math.round(interval * 1.2));
    }
  } else {
    if (repetitions === 0) {
      interval = quality === 5 ? 4 : 1;
    } else if (repetitions === 1) {
      interval = quality === 5 ? 8 : 6;
    } else {
      const multiplier = quality === 5 ? easeFactor * 1.3 : easeFactor;
      interval = Math.max(1, Math.round(interval * multiplier));
    }
    repetitions += 1;
  }

  // Standard SM-2 ease factor update
  const efDelta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  easeFactor = Math.max(1.3, Number((easeFactor + efDelta).toFixed(2)));

  return {
    repetitions,
    interval,
    easeFactor,
    lapses,
    nextReviewDate: addDaysISO(todayISO, interval),
  };
}

export function isDueToday(card: Flashcard, todayISO: string = getTodayISO()): boolean {
  return card.nextReviewDate <= todayISO;
}

export function formatIntervalLabel(days: number): string {
  if (days <= 1) return "1 dia";
  if (days < 30) return `${days} dias`;
  const months = Math.round(days / 30);
  return months === 1 ? "1 mês" : `${months} meses`;
}
