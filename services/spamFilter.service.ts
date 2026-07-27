/**
 * Multi-signal spam filtering service.
 *
 * Signals:
 * 1. Honeypot field: hidden `_hp` field should be empty — populated = bot
 * 2. Speed heuristic: submission too fast after page load = suspicious
 * 3. Content patterns: excessive URLs in text fields = spam
 */

const SPAM_THRESHOLD = 0.7;
const MIN_SUBMISSION_TIME_MS = 2000;
const MAX_URLS_PER_FIELD = 2;

export interface SpamResult {
  isSpam: boolean;
  score: number;
  reasons: string[];
}

export function analyzeSpam(
  fields: Record<string, unknown>,
  submissionTimestamp?: number
): SpamResult {
  let score = 0;
  const reasons: string[] = [];

  // 1. Honeypot
  if (fields._hp !== undefined && fields._hp !== '' && fields._hp !== null) {
    score += 0.9;
    reasons.push('Honeypot field was filled');
  }

  // 2. Speed heuristic
  if (submissionTimestamp) {
    const elapsed = Date.now() - submissionTimestamp;
    if (elapsed < MIN_SUBMISSION_TIME_MS) {
      score += 0.5;
      reasons.push(`Submitted too quickly (${elapsed}ms)`);
    }
  }

  // 3. Excessive URLs
  for (const [key, value] of Object.entries(fields)) {
    if (key === '_hp' || key === '_timestamp') continue;
    if (typeof value === 'string') {
      const urlMatches = value.match(/https?:\/\/[^\s]+/g);
      if (urlMatches && urlMatches.length > MAX_URLS_PER_FIELD) {
        score += 0.3;
        reasons.push(`Excessive URLs in field "${key}"`);
      }
    }
  }

  score = Math.min(score, 1.0);
  return { isSpam: score >= SPAM_THRESHOLD, score, reasons };
}
