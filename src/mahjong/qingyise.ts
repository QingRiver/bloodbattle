/**
 * 清一色多项听。
 *
 * 听牌：13 张门清，再摸进一张就能胡。
 * 多项听：可胡的牌不少于两种。
 * 清一色：全部是同一种数牌（万、条、筒），没有字牌，也没有第二种花色。
 *
 * 胡牌只认四面子一将。面子是顺子或刻子，将是对子。七对不算胡。
 */

export const RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
export type Rank = (typeof RANKS)[number];

export const SUITS = ["wan", "tiao", "tong"] as const;
export type Suit = (typeof SUITS)[number];

export const HONORS = ["dong", "nan", "xi", "bei", "zhong", "fa", "bai"] as const;
export type Honor = (typeof HONORS)[number];

export type MahjongTile =
  | { readonly kind: "suit"; readonly suit: Suit; readonly rank: Rank }
  | { readonly kind: "honor"; readonly honor: Honor };

export type WinPattern = "standard";

export interface Meld {
  readonly kind: "pung" | "chow";
  readonly ranks: readonly [Rank, Rank, Rank];
}

export interface StandardWin {
  readonly pair: Rank;
  readonly melds: readonly Meld[];
}

export interface ClassifiedWin {
  readonly patterns: readonly WinPattern[];
  readonly standard: StandardWin | null;
}

export interface WaitOption extends ClassifiedWin {
  readonly tile: { readonly kind: "suit"; readonly suit: Suit; readonly rank: Rank };
}

export type NineGates = "waiting" | "won";

export interface QingyiseWaitResult {
  /** 每种具体牌都不超过 4 张，点数和字牌也合法。 */
  readonly valid: boolean;
  /** 听牌不成立时的说明。听牌成立时为 null。 */
  readonly message: string | null;
  readonly tileCount: number;
  readonly isQingyise: boolean;
  readonly suit: Suit | null;
  readonly isTenpai: boolean;
  /** 可胡牌的种类达到两种。 */
  readonly isMultiWait: boolean;
  readonly waitCount: number;
  readonly waits: readonly WaitOption[];
  /** 13 张九莲宝灯形为 waiting；在它上面多一张成胡为 won。 */
  readonly nineGates: NineGates | null;
  readonly isCompleteWin: boolean;
  readonly win: ClassifiedWin | null;
}

export const SUIT_LABEL: Record<Suit, string> = {
  wan: "万",
  tiao: "条",
  tong: "筒",
};

export const RANK_TEXT = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"] as const;

export const HONOR_LABEL: Record<Honor, string> = {
  dong: "东",
  nan: "南",
  xi: "西",
  bei: "北",
  zhong: "中",
  fa: "发",
  bai: "白",
};

export const HONOR_NAME: Record<Honor, string> = {
  dong: "东风",
  nan: "南风",
  xi: "西风",
  bei: "北风",
  zhong: "红中",
  fa: "发财",
  bai: "白板",
};

const SUIT_ORDER: Record<Suit, number> = { wan: 0, tiao: 1, tong: 2 };
const HONOR_ORDER: Record<Honor, number> = {
  dong: 0,
  nan: 1,
  xi: 2,
  bei: 3,
  zhong: 4,
  fa: 5,
  bai: 6,
};
const NINE_GATES_COUNTS = [3, 1, 1, 1, 1, 1, 1, 1, 3] as const;
const HONOR_SET: ReadonlySet<string> = new Set(HONORS);
const winMemo = new Map<number, boolean>();
const shapeMemo = new Map<number, ClassifiedWin | null>();

export function tileName(tile: MahjongTile): string {
  if (tile.kind === "honor") return HONOR_NAME[tile.honor];
  return `${RANK_TEXT[tile.rank]}${SUIT_LABEL[tile.suit]}`;
}

export function tileKey(tile: MahjongTile): string {
  return tile.kind === "suit" ? `suit:${tile.suit}:${tile.rank}` : `honor:${tile.honor}`;
}

export function suitTiles(suit: Suit, ranks: readonly Rank[]): MahjongTile[] {
  return ranks.map((rank) => ({ kind: "suit", suit, rank }));
}

export function compareTiles(left: MahjongTile, right: MahjongTile): number {
  if (left.kind !== right.kind) return left.kind === "suit" ? -1 : 1;
  if (left.kind === "suit" && right.kind === "suit") {
    return SUIT_ORDER[left.suit] - SUIT_ORDER[right.suit] || left.rank - right.rank;
  }
  if (left.kind === "honor" && right.kind === "honor") {
    return HONOR_ORDER[left.honor] - HONOR_ORDER[right.honor];
  }
  return 0;
}

export function sortTiles(tiles: readonly MahjongTile[]): MahjongTile[] {
  return [...tiles].sort(compareTiles);
}

export function analyzeQingyiseMultiWait(tiles: readonly MahjongTile[]): QingyiseWaitResult {
  if (tiles.length === 0) {
    return createResult({ valid: true, message: "还没有牌" });
  }

  for (const tile of tiles) {
    if (tile.kind === "suit" && !isRank(tile.rank)) {
      return createResult({
        valid: false,
        tileCount: tiles.length,
        message: "数牌点数必须是 1 到 9",
      });
    }
    if (tile.kind === "honor" && !HONOR_SET.has(tile.honor)) {
      return createResult({
        valid: false,
        tileCount: tiles.length,
        message: "字牌不合法",
      });
    }
  }

  const seen = new Map<string, number>();
  for (const tile of tiles) {
    const key = tileKey(tile);
    const next = (seen.get(key) ?? 0) + 1;
    if (next > 4) {
      return createResult({
        valid: false,
        tileCount: tiles.length,
        message: "同一张牌不能超过 4 张",
      });
    }
    seen.set(key, next);
  }

  const suits = new Set<Suit>();
  let hasHonor = false;
  for (const tile of tiles) {
    if (tile.kind === "honor") hasHonor = true;
    else suits.add(tile.suit);
  }

  if (hasHonor || suits.size !== 1) {
    return createResult({
      valid: true,
      tileCount: tiles.length,
      isQingyise: false,
      message: hasHonor ? "含有字牌，不是清一色" : "含有多种花色，不是清一色",
    });
  }

  const suit = [...suits][0] ?? null;
  const counts = countSuit(tiles);
  const nineGates = nineGatesStatus(counts, tiles.length);

  if (tiles.length === 14 && suit) {
    const win = classifyWin(counts);
    return createResult({
      valid: true,
      tileCount: 14,
      isQingyise: true,
      suit,
      nineGates,
      isCompleteWin: win !== null,
      win,
      message: win
        ? nineGates === "won"
          ? "九莲宝灯，这 14 张已经胡牌"
          : "这 14 张已经胡牌"
        : "14 张还没有胡",
    });
  }

  if (tiles.length !== 13 || !suit) {
    return createResult({
      valid: true,
      tileCount: tiles.length,
      isQingyise: true,
      suit,
      nineGates,
      message: `现在 ${tiles.length} 张，听牌需要 13 张`,
    });
  }

  const waits = collectWaits(suit, counts);
  const waitCount = waits.length;
  return createResult({
    valid: true,
    message: waitCount === 0 ? "清一色，尚未听牌" : null,
    tileCount: 13,
    isQingyise: true,
    suit,
    isTenpai: waitCount > 0,
    isMultiWait: waitCount >= 2,
    waitCount,
    waits,
    nineGates,
  });
}

/** 把同花色手牌收成 9 格计数，下标 0 是一。 */
export function suitCounts(tiles: readonly MahjongTile[]): number[] {
  return countSuit(tiles);
}

/**
 * 这 9 格计数能不能胡。只认四面子一将。
 * 键是每格 0–4 的九元组；超出这个范围的计数不进缓存。
 */
export function isStandardWin(counts: readonly number[]): boolean {
  const key = countKey(counts);
  if (key === null) return canStandardWin(counts);
  const hit = winMemo.get(key);
  if (hit !== undefined) return hit;
  const win = canStandardWin(counts);
  winMemo.set(key, win);
  return win;
}

/** 给出一种拆法。不能胡时是 null。同一种计数只拆一次。 */
export function classifyStandardWin(counts: readonly number[]): ClassifiedWin | null {
  const key = countKey(counts);
  if (key !== null) {
    const hit = shapeMemo.get(key);
    if (hit !== undefined) return hit;
  }
  if (!isStandardWin(counts)) {
    if (key !== null) shapeMemo.set(key, null);
    return null;
  }
  const standard = findStandardWin(counts);
  const win = standard ? { patterns: ["standard"] as const, standard } : null;
  if (key !== null) shapeMemo.set(key, win);
  return win;
}

/** 13 张计数再各补一张，列出能胡的牌和一种拆法。传入的计数不会被改掉。 */
export function collectStandardWaits(suit: Suit, counts: readonly number[]): WaitOption[] {
  return collectWaits(suit, counts.slice());
}

function collectWaits(suit: Suit, counts: number[]): WaitOption[] {
  const waits: WaitOption[] = [];
  for (let index = 0; index < 9; index += 1) {
    if (counts[index] >= 4) continue;
    counts[index] += 1;
    const win = classifyStandardWin(counts);
    counts[index] -= 1;
    if (!win) continue;
    waits.push({
      tile: { kind: "suit", suit, rank: rankAt(index) },
      patterns: win.patterns,
      standard: win.standard,
    });
  }
  return waits;
}

function classifyWin(counts: readonly number[]): ClassifiedWin | null {
  return classifyStandardWin(counts);
}

function findStandardWin(counts: readonly number[]): StandardWin | null {
  for (let index = 0; index < 9; index += 1) {
    if (counts[index] < 2) continue;
    const next = counts.slice();
    next[index] -= 2;
    const melds: Meld[] = [];
    if (takeMelds(next, melds)) return { pair: rankAt(index), melds };
  }
  return null;
}

function canStandardWin(counts: readonly number[]): boolean {
  for (let index = 0; index < 9; index += 1) {
    if (counts[index] < 2) continue;
    const next = counts.slice();
    next[index] -= 2;
    if (takeMelds(next, null)) return true;
  }
  return false;
}

function takeMelds(counts: number[], melds: Meld[] | null): boolean {
  let index = 0;
  while (index < 9 && counts[index] === 0) index += 1;
  if (index === 9) return true;

  if (counts[index] >= 3) {
    counts[index] -= 3;
    if (melds) {
      melds.push({ kind: "pung", ranks: [rankAt(index), rankAt(index), rankAt(index)] });
    }
    if (takeMelds(counts, melds)) return true;
    if (melds) melds.pop();
    counts[index] += 3;
  }

  if (index <= 6 && counts[index] > 0 && counts[index + 1] > 0 && counts[index + 2] > 0) {
    counts[index] -= 1;
    counts[index + 1] -= 1;
    counts[index + 2] -= 1;
    if (melds) {
      melds.push({
        kind: "chow",
        ranks: [rankAt(index), rankAt(index + 1), rankAt(index + 2)],
      });
    }
    if (takeMelds(counts, melds)) return true;
    if (melds) melds.pop();
    counts[index] += 1;
    counts[index + 1] += 1;
    counts[index + 2] += 1;
  }

  return false;
}

/** 每格 0–4 时压成一个整数。不合法就返回 null，调用方不缓存。 */
function countKey(counts: readonly number[]): number | null {
  if (counts.length !== 9) return null;
  let key = 0;
  for (let index = 0; index < 9; index += 1) {
    const count = counts[index];
    if (!Number.isInteger(count) || count < 0 || count > 4) return null;
    key = key * 5 + count;
  }
  return key;
}

function nineGatesStatus(counts: readonly number[], tileCount: number): NineGates | null {
  if (tileCount === 13 && counts.every((count, index) => count === NINE_GATES_COUNTS[index])) {
    return "waiting";
  }
  if (tileCount !== 14) return null;
  let extra = 0;
  for (let index = 0; index < 9; index += 1) {
    const diff = counts[index] - NINE_GATES_COUNTS[index];
    if (diff < 0) return null;
    extra += diff;
  }
  return extra === 1 ? "won" : null;
}

function countSuit(tiles: readonly MahjongTile[]): number[] {
  const counts = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (const tile of tiles) {
    if (tile.kind === "suit") counts[tile.rank - 1] += 1;
  }
  return counts;
}

function rankAt(index: number): Rank {
  return (index + 1) as Rank;
}

function isRank(value: number): value is Rank {
  return Number.isInteger(value) && value >= 1 && value <= 9;
}

function createResult(
  overrides: Partial<QingyiseWaitResult> & Pick<QingyiseWaitResult, "valid" | "message">,
): QingyiseWaitResult {
  return {
    valid: overrides.valid,
    message: overrides.message,
    tileCount: overrides.tileCount ?? 0,
    isQingyise: overrides.isQingyise ?? false,
    suit: overrides.suit ?? null,
    isTenpai: overrides.isTenpai ?? false,
    isMultiWait: overrides.isMultiWait ?? false,
    waitCount: overrides.waitCount ?? 0,
    waits: overrides.waits ?? [],
    nineGates: overrides.nineGates ?? null,
    isCompleteWin: overrides.isCompleteWin ?? false,
    win: overrides.win ?? null,
  };
}
