import { useMemo, useState } from "react";
import { ranksFromCounts, summarizeQingyiseTenpai, type TenpaiSummary } from "../mahjong/enumerate";
import { SUIT_LABEL, type Suit } from "../mahjong/qingyise";

const PAGE_SIZE = 20;

interface TenpaiCatalogProps {
  suit: Suit;
  onLoad: (counts: readonly number[]) => void;
}

export function TenpaiCatalog({ suit, onLoad }: TenpaiCatalogProps) {
  const [summary, setSummary] = useState<TenpaiSummary | null>(null);
  const [width, setWidth] = useState<number | "all">("all");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    if (!summary) return [];
    if (width === "all") return summary.patterns;
    return summary.patterns.filter((pattern) => pattern.waits.length === width);
  }, [summary, width]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const visible = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  return (
    <section className="catalog" aria-label="全部听牌">
      <h2>全部听牌</h2>
      <p className="blurb">
        单门 1 到 9，每种最多 4 张，合计 13 张。点一条，按当前花色载入手牌。
      </p>
      {summary ? (
        <>
          <p data-testid="catalog-stats">
            合法 {summary.legalCount.toLocaleString("zh-CN")} 种，听牌{" "}
            {summary.tenpaiCount.toLocaleString("zh-CN")} 种。
          </p>
          <div className="catalog-filters">
            <button
              type="button"
              className={width === "all" ? "chip is-on" : "chip"}
              aria-pressed={width === "all"}
              onClick={() => {
                setWidth("all");
                setPage(0);
              }}
            >
              全部 {summary.tenpaiCount.toLocaleString("zh-CN")}
            </button>
            {summary.byWaitCount.slice(1).map((count, index) => {
              const waitCount = index + 1;
              return (
                <button
                  key={waitCount}
                  type="button"
                  className={width === waitCount ? "chip is-on" : "chip"}
                  aria-pressed={width === waitCount}
                  onClick={() => {
                    setWidth(waitCount);
                    setPage(0);
                  }}
                >
                  {waitCount} 面 {count.toLocaleString("zh-CN")}
                </button>
              );
            })}
          </div>
          <div className="pattern-list">
            {visible.map((pattern, index) => (
              <button
                key={pattern.counts.join("")}
                type="button"
                className="pattern"
                data-testid={`pattern-${index}`}
                onClick={() => onLoad(pattern.counts)}
              >
                <strong>{ranksFromCounts(pattern.counts).join("")}</strong>
                <span>
                  听 {pattern.waits.join("、")}
                  {SUIT_LABEL[suit]} · {pattern.waits.length} 种
                </span>
              </button>
            ))}
          </div>
          <div className="pager">
            <button
              type="button"
              className="chip"
              disabled={safePage === 0}
              onClick={() => setPage(safePage - 1)}
            >
              上一页
            </button>
            <span>
              第 {safePage + 1} / {pageCount} 页
            </span>
            <button
              type="button"
              className="chip"
              disabled={safePage >= pageCount - 1}
              onClick={() => setPage(safePage + 1)}
            >
              下一页
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="catalog-open" data-testid="catalog-open" onClick={() => setSummary(summarizeQingyiseTenpai())}>
          统计并列出听牌
        </button>
      )}
    </section>
  );
}
