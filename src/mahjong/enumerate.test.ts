import { describe, expect, it } from "vitest";
import {
  enumerateQingyiseTenpai,
  enumerateQingyiseTenpaiByWins,
  summarizeQingyiseTenpai,
  type TenpaiPattern,
} from "./enumerate";

function signature(pattern: TenpaiPattern): string {
  return `${pattern.counts.join("")}:${pattern.waits.join("")}`;
}

describe("清一色听牌枚举", () => {
  const summary = summarizeQingyiseTenpai();

  it("合法 13 张有 93600 种，其中 40070 种听牌", () => {
    expect(summary.legalCount).toBe(93600);
    expect(summary.tenpaiCount).toBe(40070);
    expect(summary.patterns).toHaveLength(40070);
    expect(summary.byWaitCount).toEqual([0, 14067, 14493, 6739, 2948, 1335, 392, 79, 16, 1]);
  });

  it("九面听只有九莲 311111113", () => {
    const nineWaits = summary.patterns.filter((pattern) => pattern.waits.length === 9);
    expect(nineWaits).toHaveLength(1);
    expect(nineWaits[0]?.counts).toEqual([3, 1, 1, 1, 1, 1, 1, 1, 3]);
    expect(nineWaits[0]?.waits).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(summary.patterns[0]).toBe(nineWaits[0]);
  });

  it("从 14 张胡牌反推，得到同一批听牌", () => {
    const forward = enumerateQingyiseTenpai().map(signature);
    const reverse = enumerateQingyiseTenpaiByWins().map(signature);
    expect(reverse).toEqual(forward);
  });
});
