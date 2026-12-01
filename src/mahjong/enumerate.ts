import { isStandardWin, type Rank } from "./qingyise";

export interface TenpaiPattern {
  readonly counts: readonly number[];
  readonly waits: readonly Rank[];
}

export interface TenpaiSummary {
  readonly legalCount: number;
  readonly tenpaiCount: number;
  /** 下标是听口种数。0 的位置空着，1 到 9 才有数。 */
  readonly byWaitCount: readonly number[];
  readonly patterns: readonly TenpaiPattern[];
}

let cached: TenpaiSummary | null = null;

/** 正向穷举。结果只算一次。 */
export function summarizeQingyiseTenpai(): TenpaiSummary {
  cached ??= enumerateForward();
  return cached;
}

export function enumerateQingyiseTenpai(): readonly TenpaiPattern[] {
  return summarizeQingyiseTenpai().patterns;
}

export function ranksFromCounts(counts: readonly number[]): Rank[] {
  const ranks: Rank[] = [];
  for (let index = 0; index < counts.length; index += 1) {
    const rank = (index + 1) as Rank;
    for (let copy = 0; copy < counts[index]; copy += 1) ranks.push(rank);
  }
  return ranks;
}

/**
 * 先找出全部 14 张胡牌，再各打掉一张，归并成 13 张听牌。
 * 用来和正向枚举对答案，不作为对外的第二份目录。
 */
export function enumerateQingyiseTenpaiByWins(): TenpaiPattern[] {
  const found = new Map<string, { counts: number[]; waits: Rank[] }>();
  walkCounts(14, (counts) => {
    if (!isStandardWin(counts)) return;
    for (let rank = 0; rank < 9; rank += 1) {
      if (counts[rank] === 0) continue;
      counts[rank] -= 1;
      const key = counts.join(",");
      let entry = found.get(key);
      if (!entry) {
        entry = { counts: counts.slice(), waits: [] };
        found.set(key, entry);
      }
      entry.waits.push((rank + 1) as Rank);
      counts[rank] += 1;
    }
  });

  const patterns: TenpaiPattern[] = [];
  for (const entry of found.values()) {
    entry.waits.sort((left, right) => left - right);
    patterns.push(entry);
  }
  patterns.sort(comparePatterns);
  return patterns;
}

function enumerateForward(): TenpaiSummary {
  const patterns: TenpaiPattern[] = [];
  const byWaitCount = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  let legalCount = 0;

  walkCounts(13, (counts) => {
    legalCount += 1;
    const waits: Rank[] = [];
    for (let rank = 0; rank < 9; rank += 1) {
      if (counts[rank] >= 4) continue;
      counts[rank] += 1;
      if (isStandardWin(counts)) waits.push((rank + 1) as Rank);
      counts[rank] -= 1;
    }
    if (waits.length === 0) return;
    byWaitCount[waits.length] += 1;
    patterns.push({ counts: counts.slice(), waits });
  });

  patterns.sort(comparePatterns);
  return {
    legalCount,
    tenpaiCount: patterns.length,
    byWaitCount,
    patterns,
  };
}

function walkCounts(total: number, visit: (counts: number[]) => void): void {
  const counts = [0, 0, 0, 0, 0, 0, 0, 0, 0];

  const step = (index: number, left: number): void => {
    if (index === 8) {
      if (left > 4) return;
      counts[8] = left;
      visit(counts);
      counts[8] = 0;
      return;
    }
    const max = Math.min(4, left);
    for (let count = 0; count <= max; count += 1) {
      counts[index] = count;
      step(index + 1, left - count);
      counts[index] = 0;
    }
  };

  step(0, total);
}

function comparePatterns(left: TenpaiPattern, right: TenpaiPattern): number {
  if (right.waits.length !== left.waits.length) return right.waits.length - left.waits.length;
  for (let index = 0; index < 9; index += 1) {
    const diff = left.counts[index] - right.counts[index];
    if (diff !== 0) return diff;
  }
  return 0;
}
