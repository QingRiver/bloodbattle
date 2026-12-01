import type { CSSProperties } from "react";
import {
  HONOR_LABEL,
  RANK_TEXT,
  tileName,
  type Honor,
  type MahjongTile as TileModel,
  type Rank,
  type Suit,
} from "../mahjong/qingyise";

const PIP_LAYOUT: Record<Rank, ReadonlyArray<readonly [number, number]>> = {
  1: [[50, 50]],
  2: [[50, 30], [50, 70]],
  3: [[50, 22], [50, 50], [50, 78]],
  4: [[34, 30], [66, 30], [34, 70], [66, 70]],
  5: [[34, 26], [66, 26], [50, 50], [34, 74], [66, 74]],
  6: [[34, 22], [66, 22], [34, 50], [66, 50], [34, 78], [66, 78]],
  7: [[34, 18], [66, 18], [50, 36], [34, 54], [66, 54], [34, 78], [66, 78]],
  8: [[34, 16], [66, 16], [34, 37], [66, 37], [34, 58], [66, 58], [34, 79], [66, 79]],
  9: [[28, 22], [50, 22], [72, 22], [28, 50], [50, 50], [72, 50], [28, 78], [50, 78], [72, 78]],
};

interface MahjongTileProps {
  tile: TileModel;
  onClick?: () => void;
  disabled?: boolean;
  pressed?: boolean;
  size?: "md" | "sm";
  label?: string;
}

export function MahjongTile({
  tile,
  onClick,
  disabled = false,
  pressed,
  size = "md",
  label,
}: MahjongTileProps) {
  const className = [
    "tile",
    size === "sm" ? "tile-sm" : "tile-md",
    pressed ? "is-active" : "",
    tile.kind === "honor" ? `tile-honor honor-${tile.honor}` : `tile-${tile.suit}`,
  ]
    .filter(Boolean)
    .join(" ");
  const face = (
    <span className="tile-face">
      {tile.kind === "honor" ? <HonorFace honor={tile.honor} /> : <SuitFace suit={tile.suit} rank={tile.rank} />}
    </span>
  );

  if (!onClick) {
    return (
      <div className={className} aria-hidden="true">
        {face}
      </div>
    );
  }

  return (
    <button
      type="button"
      className={className}
      onClick={onClick}
      disabled={disabled}
      aria-label={label ?? tileName(tile)}
      aria-pressed={pressed}
    >
      {face}
    </button>
  );
}

function SuitFace({ suit, rank }: { suit: Suit; rank: Rank }) {
  if (suit === "wan") {
    const red = rank === 1 || rank === 5 || rank === 9;
    return (
      <span className={red ? "wan is-red" : "wan"}>
        <span className="wan-rank">{RANK_TEXT[rank]}</span>
        <span className="wan-suit">万</span>
      </span>
    );
  }

  if (suit === "tiao" && rank === 1) return <Bird />;

  return (
    <span className="pips">
      {PIP_LAYOUT[rank].map(([x, y], index) => (
        <span
          key={`${x}-${y}`}
          className={[
            suit === "tong" ? "pip" : "stick",
            isAccent(rank, index) ? "is-accent" : "",
            rank === 1 ? "is-solo" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          style={{ left: `${x}%`, top: `${y}%` } satisfies CSSProperties}
        />
      ))}
    </span>
  );
}

function isAccent(rank: Rank, index: number): boolean {
  if (rank === 1) return true;
  if (rank === 5 && index === 2) return true;
  if (rank === 9 && index === 4) return true;
  return false;
}

function HonorFace({ honor }: { honor: Honor }) {
  return <span className="honor-char">{HONOR_LABEL[honor]}</span>;
}

function Bird() {
  return (
    <svg className="bird" viewBox="0 0 48 64" aria-hidden="true">
      <path d="M8 36c2-10 8-16 16-16 2 6-2 10-6 12 6 1 12 6 12 14 0 6-5 10-12 10-8 0-14-6-14-14 0-2 .4-4 1-6z" fill="#1f6b45" />
      <circle cx="30" cy="20" r="7" fill="#1f6b45" />
      <circle cx="32.5" cy="18.5" r="1.1" fill="#f7f1e1" />
      <path d="M36 20l8-3-6 5z" fill="#c5362b" />
      <path d="M14 34c-8-2-12 6-8 10 3-4 7-6 12-5" fill="#164e32" />
      <path d="M18 44h14" stroke="#d7b15a" strokeWidth="1.4" />
    </svg>
  );
}
