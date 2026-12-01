import type { Rank, Suit } from "./qingyise";

export interface HandPreset {
  readonly id: string;
  readonly name: string;
  readonly blurb: string;
  readonly suit: Suit;
  readonly ranks: readonly Rank[];
}

/** 清一色里最常拿来对照的三种听牌。 */
export const PRESETS: readonly HandPreset[] = [
  {
    id: "nine-gates",
    name: "九莲宝灯",
    blurb: "1112345678999。1 到 9 每张都能胡，是同花色里唯一的九面听。",
    suit: "wan",
    ranks: [1, 1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 9],
  },
  {
    id: "wait-8",
    name: "胡 8 张",
    blurb: "2223456777999。和九莲同一路的刻子搭子，可胡 1 到 8，共 8 张。",
    suit: "wan",
    ranks: [2, 2, 2, 3, 4, 5, 6, 7, 7, 7, 9, 9, 9],
  },
  {
    id: "wait-6",
    name: "胡 6 张",
    blurb: "1112223334555。低段三个刻子再加 4 和三个 5，可胡 1 到 6。",
    suit: "wan",
    ranks: [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 5, 5, 5],
  },
];
