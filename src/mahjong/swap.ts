import {
  analyzeQingyiseMultiWait,
  isStandardWin,
  suitCounts,
  type MahjongTile,
  type Rank,
  type Suit,
} from "./qingyise";

export interface DiscardOption {
  readonly discard: Rank;
  readonly waits: readonly Rank[];
  readonly waitCount: number;
  readonly liveTiles: number;
  readonly isMultiWait: boolean;
}

export interface SwapAnalysis {
  readonly applicable: boolean;
  readonly message: string | null;
  readonly suit: Suit | null;
  readonly alreadyWin: boolean;
  readonly options: readonly DiscardOption[];
  readonly best: DiscardOption | null;
}

/**
 * 14 张清一色，试打每一种还在手里的点数。
 * 已经能胡也照样列出打法。直接胡不折成剩余张数，只由 alreadyWin 表示。
 * 剩余张数 = 每个听口的 (4 − 打出后手里该点数的张数) 之和。
 */
export function analyzeSwap(tiles: readonly MahjongTile[]): SwapAnalysis {
  const judged = analyzeQingyiseMultiWait(tiles);
  if (!judged.valid || !judged.isQingyise || judged.tileCount !== 14 || !judged.suit) {
    return {
      applicable: false,
      message: judged.message ?? "换张要看 14 张清一色",
      suit: judged.isQingyise ? judged.suit : null,
      alreadyWin: false,
      options: [],
      best: null,
    };
  }

  const counts = suitCounts(tiles);
  const options: DiscardOption[] = [];
  for (let index = 0; index < 9; index += 1) {
    if (counts[index] === 0) continue;
    counts[index] -= 1;
    const waits = waitsOf(counts);
    options.push({
      discard: (index + 1) as Rank,
      waits,
      waitCount: waits.length,
      liveTiles: liveTiles(counts, waits),
      isMultiWait: waits.length >= 2,
    });
    counts[index] += 1;
  }

  options.sort(
    (left, right) =>
      right.liveTiles - left.liveTiles || right.waitCount - left.waitCount || left.discard - right.discard,
  );

  return {
    applicable: true,
    message: null,
    suit: judged.suit,
    alreadyWin: judged.isCompleteWin,
    options,
    best: options[0] ?? null,
  };
}

function waitsOf(counts: number[]): Rank[] {
  const waits: Rank[] = [];
  for (let rank = 0; rank < 9; rank += 1) {
    if (counts[rank] >= 4) continue;
    counts[rank] += 1;
    if (isStandardWin(counts)) waits.push((rank + 1) as Rank);
    counts[rank] -= 1;
  }
  return waits;
}

function liveTiles(counts: readonly number[], waits: readonly Rank[]): number {
  let total = 0;
  for (const rank of waits) total += 4 - counts[rank - 1];
  return total;
}
