import { describe, expect, it } from "vitest";
import { PRESETS } from "./presets";
import {
  analyzeQingyiseMultiWait,
  suitTiles,
  type MahjongTile,
  type QingyiseWaitResult,
  type Rank,
  type Suit,
} from "./qingyise";

function hand(suit: Suit, ranks: readonly Rank[]): MahjongTile[] {
  return suitTiles(suit, ranks);
}

function waitRanks(result: QingyiseWaitResult): Rank[] {
  return result.waits.map((wait) => wait.tile.rank);
}

const NINE_GATES = [1, 1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 9] as const;
const WAIT_EIGHT = [2, 2, 2, 3, 4, 5, 6, 7, 7, 7, 9, 9, 9] as const;
const WAIT_SIX = [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 5, 5, 5] as const;

describe("九莲宝灯", () => {
  it("万子 1112345678999 听 1 到 9，且是唯一这种九面听的牌形", () => {
    const result = analyzeQingyiseMultiWait(hand("wan", NINE_GATES));

    expect(result.valid).toBe(true);
    expect(result.isQingyise).toBe(true);
    expect(result.suit).toBe("wan");
    expect(result.nineGates).toBe("waiting");
    expect(result.isTenpai).toBe(true);
    expect(result.isMultiWait).toBe(true);
    expect(result.isCompleteWin).toBe(false);
    expect(result.waitCount).toBe(9);
    expect(waitRanks(result)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(result.waits.every((wait) => wait.patterns.every((pattern) => pattern === "standard"))).toBe(
      true,
    );
  });

  it("条、筒与万的听口相同，听牌花色跟着整手牌走", () => {
    for (const suit of ["tiao", "tong"] as const) {
      const result = analyzeQingyiseMultiWait(hand(suit, NINE_GATES));
      expect(result.isQingyise).toBe(true);
      expect(result.suit).toBe(suit);
      expect(result.nineGates).toBe("waiting");
      expect(waitRanks(result)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      expect(result.waits.every((wait) => wait.tile.suit === suit)).toBe(true);
    }
  });

  it("乱序输入不影响听口", () => {
    const shuffled = [9, 1, 8, 1, 7, 1, 6, 9, 5, 2, 9, 4, 3] as const;
    const result = analyzeQingyiseMultiWait(hand("wan", shuffled));
    expect(waitRanks(result)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(result.nineGates).toBe("waiting");
  });

  it("摸 5 的拆法是将 5，刻 1、顺 234、顺 678、刻 9", () => {
    const five = analyzeQingyiseMultiWait(hand("wan", NINE_GATES)).waits.find((wait) => wait.tile.rank === 5);
    expect(five?.patterns).toEqual(["standard"]);
    expect(five?.standard).toEqual({
      pair: 5,
      melds: [
        { kind: "pung", ranks: [1, 1, 1] },
        { kind: "chow", ranks: [2, 3, 4] },
        { kind: "chow", ranks: [6, 7, 8] },
        { kind: "pung", ranks: [9, 9, 9] },
      ],
    });
  });

  it("九莲再摸进 1 到 9 的任意一张，都是九莲宝灯胡牌", () => {
    for (const rank of [1, 2, 3, 4, 5, 6, 7, 8, 9] as const) {
      const result = analyzeQingyiseMultiWait(hand("wan", [...NINE_GATES, rank]));
      expect(result.tileCount).toBe(14);
      expect(result.isTenpai).toBe(false);
      expect(result.isMultiWait).toBe(false);
      expect(result.isCompleteWin).toBe(true);
      expect(result.nineGates).toBe("won");
      expect(result.win?.patterns).toEqual(["standard"]);
    }
  });
});

describe("胡 8 张", () => {
  it("2223456777999 听 1 到 8，不是九莲宝灯", () => {
    const result = analyzeQingyiseMultiWait(hand("tiao", WAIT_EIGHT));

    expect(result.isQingyise).toBe(true);
    expect(result.suit).toBe("tiao");
    expect(result.nineGates).toBe(null);
    expect(result.isTenpai).toBe(true);
    expect(result.isMultiWait).toBe(true);
    expect(result.waitCount).toBe(8);
    expect(waitRanks(result)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(result.waits.map((wait) => wait.patterns)).toEqual([
      ["standard"],
      ["standard"],
      ["standard"],
      ["standard"],
      ["standard"],
      ["standard"],
      ["standard"],
      ["standard"],
    ]);
  });

  it("摸 1 的拆法是将 2，顺 123、顺 456、刻 7、刻 9", () => {
    const one = analyzeQingyiseMultiWait(hand("wan", WAIT_EIGHT)).waits.find((wait) => wait.tile.rank === 1);
    expect(one?.standard).toEqual({
      pair: 2,
      melds: [
        { kind: "chow", ranks: [1, 2, 3] },
        { kind: "chow", ranks: [4, 5, 6] },
        { kind: "pung", ranks: [7, 7, 7] },
        { kind: "pung", ranks: [9, 9, 9] },
      ],
    });
  });
});

describe("胡 6 张", () => {
  it("1112223334555 听 1 到 6", () => {
    const result = analyzeQingyiseMultiWait(hand("tong", WAIT_SIX));

    expect(result.isQingyise).toBe(true);
    expect(result.suit).toBe("tong");
    expect(result.isMultiWait).toBe(true);
    expect(result.waitCount).toBe(6);
    expect(waitRanks(result)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(result.waits.every((wait) => [...wait.patterns].join() === "standard")).toBe(true);
  });

  it("摸 1 的拆法是将 1，顺 123、顺 123、顺 234、刻 5", () => {
    const one = analyzeQingyiseMultiWait(hand("wan", WAIT_SIX)).waits.find((wait) => wait.tile.rank === 1);
    expect(one?.standard).toEqual({
      pair: 1,
      melds: [
        { kind: "chow", ranks: [1, 2, 3] },
        { kind: "chow", ranks: [1, 2, 3] },
        { kind: "chow", ranks: [2, 3, 4] },
        { kind: "pung", ranks: [5, 5, 5] },
      ],
    });
  });
});

describe("一面听和不成听", () => {
  it("单骑九万只听一张，是听牌但不是多项听", () => {
    const result = analyzeQingyiseMultiWait(hand("wan", [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 9]));
    expect(result.isTenpai).toBe(true);
    expect(result.isMultiWait).toBe(false);
    expect(result.waitCount).toBe(1);
    expect(waitRanks(result)).toEqual([9]);
    expect(result.waits[0]?.patterns).toEqual(["standard"]);
    expect(result.waits[0]?.standard?.pair).toBe(9);
  });

  it("纯七对不算听牌，补成七对也不算胡", () => {
    const waiting = analyzeQingyiseMultiWait(hand("wan", [1, 1, 2, 2, 4, 4, 5, 5, 7, 7, 8, 8, 9]));
    expect(waiting.isQingyise).toBe(true);
    expect(waiting.isTenpai).toBe(false);
    expect(waiting.isMultiWait).toBe(false);
    expect(waiting.waitCount).toBe(0);
    expect(waiting.message).toBe("清一色，尚未听牌");

    const complete = analyzeQingyiseMultiWait(hand("wan", [1, 1, 2, 2, 4, 4, 5, 5, 7, 7, 8, 8, 9, 9]));
    expect(complete.isCompleteWin).toBe(false);
    expect(complete.win).toBe(null);
    expect(complete.message).toBe("14 张还没有胡");
  });

  it("1357924681359 是清一色，但没有听口", () => {
    const result = analyzeQingyiseMultiWait(hand("wan", [1, 3, 5, 7, 9, 2, 4, 6, 8, 1, 3, 5, 9]));
    expect(result.isQingyise).toBe(true);
    expect(result.isTenpai).toBe(false);
    expect(result.isMultiWait).toBe(false);
    expect(result.waitCount).toBe(0);
    expect(result.message).toBe("清一色，尚未听牌");
  });
});

describe("张数、花色和非法牌", () => {
  it("九莲少一张时仍是清一色，只是还没到听牌张数", () => {
    const result = analyzeQingyiseMultiWait(hand("wan", [1, 1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9]));
    expect(result.tileCount).toBe(12);
    expect(result.isQingyise).toBe(true);
    expect(result.isTenpai).toBe(false);
    expect(result.nineGates).toBe(null);
    expect(result.message).toBe("现在 12 张，听牌需要 13 张");
  });

  it("四个刻子加一对已经胡了，但不是九莲", () => {
    const result = analyzeQingyiseMultiWait(hand("wan", [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 9, 9]));
    expect(result.isCompleteWin).toBe(true);
    expect(result.isTenpai).toBe(false);
    expect(result.nineGates).toBe(null);
    expect(result.win?.patterns).toEqual(["standard"]);
  });

  it("14 张凑不出将，就还没有胡", () => {
    const result = analyzeQingyiseMultiWait(
      hand("wan", [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 7]),
    );
    expect(result.isQingyise).toBe(true);
    expect(result.isCompleteWin).toBe(false);
    expect(result.message).toBe("14 张还没有胡");
  });

  it("混进另一种数牌不是清一色", () => {
    const tiles = hand("wan", [1, 1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9]);
    tiles.push({ kind: "suit", suit: "tiao", rank: 9 });
    const result = analyzeQingyiseMultiWait(tiles);
    expect(result.valid).toBe(true);
    expect(result.isQingyise).toBe(false);
    expect(result.isMultiWait).toBe(false);
    expect(result.message).toBe("含有多种花色，不是清一色");
  });

  it("夹一张红中不是清一色", () => {
    const tiles = hand("wan", [1, 1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9]);
    tiles.push({ kind: "honor", honor: "zhong" });
    const result = analyzeQingyiseMultiWait(tiles);
    expect(result.isQingyise).toBe(false);
    expect(result.isTenpai).toBe(false);
    expect(result.message).toBe("含有字牌，不是清一色");
  });

  it("第五张相同的牌不合法", () => {
    const result = analyzeQingyiseMultiWait(hand("wan", [1, 1, 1, 1, 1]));
    expect(result.valid).toBe(false);
    expect(result.isQingyise).toBe(false);
    expect(result.message).toBe("同一张牌不能超过 4 张");
  });

  it("空牌不算清一色，也不算听牌", () => {
    const result = analyzeQingyiseMultiWait([]);
    expect(result.valid).toBe(true);
    expect(result.tileCount).toBe(0);
    expect(result.isQingyise).toBe(false);
    expect(result.isMultiWait).toBe(false);
    expect(result.message).toBe("还没有牌");
  });
});

describe("展示用牌例和判定用的是同一手牌", () => {
  it("三个主牌例就是九莲、胡 8 张、胡 6 张", () => {
    expect(PRESETS.map((preset) => preset.id)).toEqual(["nine-gates", "wait-8", "wait-6"]);
    expect(PRESETS.map((preset) => [...preset.ranks])).toEqual([
      [...NINE_GATES],
      [...WAIT_EIGHT],
      [...WAIT_SIX],
    ]);
  });
});
