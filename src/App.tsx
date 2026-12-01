import { useMemo, useState } from "react";
import { MahjongTile } from "./components/MahjongTile";
import { TenpaiCatalog } from "./components/TenpaiCatalog";
import { ranksFromCounts } from "./mahjong/enumerate";
import { PRESETS, type HandPreset } from "./mahjong/presets";
import {
  analyzeQingyiseMultiWait,
  HONORS,
  RANKS,
  sortTiles,
  SUIT_LABEL,
  SUITS,
  suitTiles,
  tileKey,
  tileName,
  type MahjongTile as TileModel,
  type StandardWin,
  type Rank,
  type Suit,
} from "./mahjong/qingyise";
import { analyzeSwap } from "./mahjong/swap";

const HAND_LIMIT = 14;

export function App() {
  const opening = PRESETS[0];
  const [brush, setBrush] = useState<Suit>(opening.suit);
  const [tiles, setTiles] = useState<TileModel[]>(() => suitTiles(opening.suit, opening.ranks));
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const result = useMemo(() => analyzeQingyiseMultiWait(tiles), [tiles]);
  const swap = useMemo(() => analyzeSwap(tiles), [tiles]);
  const selected = result.waits.find((wait) => tileKey(wait.tile) === selectedKey) ?? result.waits[0] ?? null;
  const activePreset = PRESETS.find((preset) => sameHand(tiles, preset));

  function addTile(tile: TileModel) {
    setTiles((current) => {
      if (current.length >= HAND_LIMIT) return current;
      if (current.filter((item) => tileKey(item) === tileKey(tile)).length >= 4) return current;
      return sortTiles([...current, tile]);
    });
  }

  function removeAt(index: number) {
    setTiles((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  function loadPreset(preset: HandPreset) {
    setBrush(preset.suit);
    setTiles(suitTiles(preset.suit, preset.ranks));
    setSelectedKey(null);
  }

  function loadCounts(counts: readonly number[]) {
    setTiles(suitTiles(brush, ranksFromCounts(counts)));
    setSelectedKey(null);
  }

  function discardRank(rank: Rank) {
    setTiles((current) => {
      const index = current.findIndex((tile) => tile.kind === "suit" && tile.rank === rank);
      if (index < 0) return current;
      return current.filter((_, itemIndex) => itemIndex !== index);
    });
    setSelectedKey(null);
  }

  function repaint(suit: Suit) {
    setBrush(suit);
    setTiles((current) =>
      sortTiles(current.map((tile) => (tile.kind === "suit" ? { ...tile, suit } : tile))),
    );
  }

  const headline = describeResult(result);
  const full = tiles.length >= HAND_LIMIT;

  return (
    <main className="page">
      <header className="masthead">
        <p className="eyebrow">门清 · 四面子一将</p>
        <h1>清一色多项听</h1>
        <p className="lede">
          十三张同花色，再摸一张就能胡，而且能胡的牌不止一种。十四张已经能胡时，仍可以比较打出哪一张听得更宽。
        </p>
      </header>

      <div className="layout">
        <section className="table" aria-label="组牌">
          <div className="suit-row">
            <span className="row-label">现在抓的花色</span>
            <div className="suit-switch">
              {SUITS.map((suit) => (
                <button
                  key={suit}
                  type="button"
                  className={brush === suit ? "chip is-on" : "chip"}
                  aria-pressed={brush === suit}
                  onClick={() => setBrush(suit)}
                >
                  {SUIT_LABEL[suit]}
                </button>
              ))}
            </div>
            <button type="button" className="text-button" onClick={() => repaint(brush)}>
              数牌都改成{SUIT_LABEL[brush]}
            </button>
          </div>

          <div>
            <div className="row-label">牌池</div>
            <div className="palette" data-testid="palette">
              {RANKS.map((rank) => {
                const tile: TileModel = { kind: "suit", suit: brush, rank };
                const count = tiles.filter((item) => tileKey(item) === tileKey(tile)).length;
                const disabled = full || count >= 4;
                return (
                  <div className="palette-cell" key={rank}>
                    <MahjongTile
                      tile={tile}
                      disabled={disabled}
                      onClick={() => addTile(tile)}
                      label={disabled ? `${tileName(tile)}已不能再加入` : `加入${tileName(tile)}`}
                    />
                    <span className="count-badge">
                      {count}/4
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="row-label">字牌，加进来就不再是清一色</div>
            <div className="honor-row">
              {HONORS.map((honor) => {
                const tile: TileModel = { kind: "honor", honor };
                const count = tiles.filter((item) => tileKey(item) === tileKey(tile)).length;
                return (
                  <MahjongTile
                    key={honor}
                    tile={tile}
                    size="sm"
                    disabled={full || count >= 4}
                    onClick={() => addTile(tile)}
                    label={`加入${tileName(tile)}`}
                  />
                );
              })}
            </div>
          </div>

          <div className="hand-block">
            <div className="hand-head">
              <h2>手牌</h2>
              <span className="count-text">
                {tiles.length}/{HAND_LIMIT}
              </span>
              <button type="button" className="text-button" onClick={() => setTiles([])}>
                清空
              </button>
            </div>
            {tiles.length === 0 ? (
              <p className="empty-hand">从牌池抓牌，或直接打开下面的牌例。</p>
            ) : (
              <div className="hand" data-testid="hand">
                {tiles.map((tile, index) => {
                  const previous = tiles[index - 1];
                  const gap = previous ? groupOf(previous) !== groupOf(tile) : false;
                  return (
                    <span key={`${tileKey(tile)}-${index}`} className={gap ? "hand-gap" : undefined}>
                      <MahjongTile tile={tile} onClick={() => removeAt(index)} label={`卸下${tileName(tile)}`} />
                    </span>
                  );
                })}
              </div>
            )}
            <p className="hint">点牌池加入，点手牌卸下。十三张看听牌，十四张比较直接胡和打出哪一张。</p>
          </div>

          <div>
            <div className="row-label">经典牌例</div>
            <div className="preset-row">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={activePreset?.id === preset.id ? "preset is-on" : "preset"}
                  aria-pressed={activePreset?.id === preset.id}
                  data-testid={`preset-${preset.id}`}
                  onClick={() => loadPreset(preset)}
                >
                  <strong>{preset.name}</strong>
                  <span>{preset.id === "nine-gates" ? "听 9 张" : preset.id === "wait-8" ? "听 8 张" : "听 6 张"}</span>
                </button>
              ))}
            </div>
            {activePreset ? <p className="blurb">{activePreset.blurb}</p> : <p className="blurb">自由组牌。</p>}
          </div>
        </section>

        <section className="verdict" aria-live="polite" data-testid="verdict">
          <div className="verdict-top">
            <div>
              <p className="verdict-kicker">{result.isQingyise ? `清一色 · ${SUIT_LABEL[result.suit ?? "wan"]}` : "不是清一色"}</p>
              <h2 data-testid="headline">{headline}</h2>
              {result.message ? <p className="verdict-message">{result.message}</p> : null}
            </div>
            <Seal result={result} />
          </div>

          {result.isTenpai ? (
            <>
              <h3>可胡的牌</h3>
              <div className="wait-row" data-testid="waits">
                {result.waits.map((wait) => (
                  <div key={tileKey(wait.tile)} className="wait-cell">
                    <MahjongTile
                      tile={wait.tile}
                      pressed={selected ? tileKey(selected.tile) === tileKey(wait.tile) : false}
                      onClick={() => setSelectedKey(tileKey(wait.tile))}
                      label={`查看胡${tileName(wait.tile)}的拆法`}
                    />
                  </div>
                ))}
              </div>
              {selected?.standard ? (
                <Breakdown title={`胡 ${tileName(selected.tile)} 的一种拆法`} suit={selected.tile.suit} win={selected.standard} />
              ) : null}
            </>
          ) : null}

          {result.isCompleteWin && result.win?.standard && result.suit ? (
            <Breakdown title="已经成胡" suit={result.suit} win={result.win.standard} />
          ) : null}

          {swap.applicable && swap.suit ? (
            <div className="swap" data-testid="swap">
              <h3>换张</h3>
              {swap.alreadyWin ? (
                <p className="swap-win" data-testid="swap-win">
                  直接胡
                </p>
              ) : (
                <p className="swap-note">这 14 张还没有胡。</p>
              )}
              <p className="swap-note">打出一张之后的听口。剩余张数多的排在前面。</p>
              <div className="swap-list">
                {swap.options.map((option) => {
                  const best = swap.best?.discard === option.discard && option.waitCount > 0;
                  return (
                    <button
                      key={option.discard}
                      type="button"
                      className={best ? "swap-option is-best" : "swap-option"}
                      data-testid={`discard-${option.discard}`}
                      onClick={() => discardRank(option.discard)}
                    >
                      <span>
                        打 {option.discard}
                        {SUIT_LABEL[swap.suit ?? "wan"]}
                        {best ? " · 剩余最多" : ""}
                      </span>
                      <span>
                        {option.waitCount === 0
                          ? "打出后不听"
                          : `听 ${option.waits.join("、")} · ${option.waitCount} 种 · 剩余 ${option.liveTiles} 张`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <dl className="facts">
            <div>
              <dt>清一色</dt>
              <dd data-testid="qingyise">{result.isQingyise ? "是" : "否"}</dd>
            </div>
            <div>
              <dt>听牌</dt>
              <dd>{result.isTenpai ? "是" : "否"}</dd>
            </div>
            <div>
              <dt>多项听</dt>
              <dd data-testid="multi-wait">{result.isMultiWait ? "是" : "否"}</dd>
            </div>
            <div>
              <dt>可胡张数</dt>
              <dd data-testid="wait-count">{result.waitCount}</dd>
            </div>
          </dl>

          <p className="rules">
            听牌看 13 张门清。能胡的种类达到两种，就是多项听。清一色必须全是同一种数牌。胡牌只认四面子一将，七对不算。
          </p>
        </section>
      </div>
      <TenpaiCatalog suit={brush} onLoad={loadCounts} />
    </main>
  );
}

function Seal({ result }: { result: ReturnType<typeof analyzeQingyiseMultiWait> }) {
  const text = result.nineGates === "waiting" ? "九莲" : result.nineGates === "won" || result.isCompleteWin ? "胡" : result.isTenpai ? "听" : "待";
  return <div className={result.isTenpai || result.isCompleteWin ? "seal" : "seal is-quiet"}>{text}</div>;
}

function describeResult(result: ReturnType<typeof analyzeQingyiseMultiWait>): string {
  if (!result.valid) return "这手牌不合法";
  if (!result.isQingyise) return result.tileCount === 0 ? "先组一手牌" : "这手牌不是清一色";
  if (result.nineGates === "won") return "九莲宝灯，已经胡了";
  if (result.isCompleteWin) return "这手牌已经胡了";
  if (result.isTenpai && result.nineGates === "waiting") return "九莲宝灯，可胡 9 张";
  if (result.isTenpai) return `可胡 ${result.waitCount} 张`;
  if (result.tileCount === 13) return "清一色，尚未听牌";
  return `还差牌，现在 ${result.tileCount} 张`;
}

function Breakdown({ title, suit, win }: { title: string; suit: Suit; win: StandardWin }) {
  return (
    <div className="breakdown">
      <h3>{title}</h3>
      <div className="meld-line">
        <MeldGroup suit={suit} label="将" ranks={[win.pair, win.pair]} />
        {win.melds.map((meld, index) => (
          <MeldGroup
            key={`${meld.kind}-${meld.ranks.join("")}-${index}`}
            suit={suit}
            label={meld.kind === "pung" ? "刻" : "顺"}
            ranks={meld.ranks}
          />
        ))}
      </div>
    </div>
  );
}

function MeldGroup({ suit, label, ranks }: { suit: Suit; label: string; ranks: readonly Rank[] }) {
  return (
    <div className="meld" aria-label={`${label}${ranks.map((rank) => `${rank}${SUIT_LABEL[suit]}`).join("")}`}>
      <span className="meld-label">{label}</span>
      <span className="meld-tiles">
        {ranks.map((rank, index) => (
          <MahjongTile key={`${rank}-${index}`} size="sm" tile={{ kind: "suit", suit, rank }} />
        ))}
      </span>
    </div>
  );
}

function sameHand(tiles: readonly TileModel[], preset: HandPreset): boolean {
  const actual = sortTiles(tiles);
  const expected = sortTiles(suitTiles(preset.suit, preset.ranks));
  return actual.length === expected.length && actual.every((tile, index) => tileKey(tile) === tileKey(expected[index]));
}

function groupOf(tile: TileModel): string {
  return tile.kind === "suit" ? tile.suit : "honor";
}
