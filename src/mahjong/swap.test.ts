import { describe, expect, it } from "vitest";
import { suitTiles } from "./qingyise";
import { analyzeSwap } from "./swap";

const NINE_GATES_WON = [1, 1, 1, 2, 3, 4, 5, 5, 6, 7, 8, 9, 9, 9] as const;
const WIDER_WAIT = [5, 5, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9, 9] as const;

describe("换张", () => {
  it("九莲再摸五万已经能胡，打回五万仍是九面听，剩余张数最高", () => {
    const swap = analyzeSwap(suitTiles("wan", NINE_GATES_WON));
    const discardFive = swap.options.find((option) => option.discard === 5);

    expect(swap.applicable).toBe(true);
    expect(swap.alreadyWin).toBe(true);
    expect(discardFive?.waits).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(discardFive?.liveTiles).toBe(23);
    expect(swap.best?.discard).toBe(5);
    expect(swap.options.every((option) => option.discard === 5 || option.liveTiles < 23)).toBe(true);
  });

  it("55667778889999 已经能胡，打九听 4 到 9，剩余 11 张，高于打五", () => {
    const swap = analyzeSwap(suitTiles("wan", WIDER_WAIT));
    const discardNine = swap.options.find((option) => option.discard === 9);
    const discardFive = swap.options.find((option) => option.discard === 5);

    expect(swap.alreadyWin).toBe(true);
    expect(discardNine?.waits).toEqual([4, 5, 6, 7, 8, 9]);
    expect(discardNine?.waitCount).toBe(6);
    expect(discardNine?.liveTiles).toBe(11);
    expect(discardFive && discardNine && discardNine.liveTiles > discardFive.liveTiles).toBe(true);
    expect(swap.best?.discard).toBe(9);
  });

  it("不是 14 张清一色时不做换张", () => {
    const swap = analyzeSwap(suitTiles("wan", [1, 1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 9]));
    expect(swap.applicable).toBe(false);
    expect(swap.options).toEqual([]);
    expect(swap.best).toBeNull();
  });
});
