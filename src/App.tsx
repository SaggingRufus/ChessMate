import { useEffect, useRef, useState } from "react";
import { Chessground } from "@lichess-org/chessground";
import type { Api } from "@lichess-org/chessground/api";
import type { Key } from "@lichess-org/chessground/types";
import { Chess } from "chessops/chess";
import { makeFen } from "chessops/fen";
import { chessgroundDests } from "chessops/compat";
import { parseSquare } from "chessops/util";

import "@lichess-org/chessground/assets/chessground.base.css";
import "@lichess-org/chessground/assets/chessground.brown.css";
import "@lichess-org/chessground/assets/chessground.cburnett.css";

export default function App() {
  const boardRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<Api | null>(null);
  const gameRef = useRef(Chess.default());
  const [status, setStatus] = useState("White to move");

  const syncBoard = () => {
    const pos = gameRef.current;
    const turnLabel = pos.turn === "white" ? "White" : "Black";

    if (pos.isCheckmate()) {
      setStatus(`Checkmate! ${pos.turn === "white" ? "Black" : "White"} wins`);
    } else if (pos.isStalemate()) {
      setStatus("Stalemate!");
    } else if (pos.isCheck()) {
      setStatus(`${turnLabel} is in check`);
    } else {
      setStatus(`${turnLabel} to move`);
    }

    apiRef.current?.set({
      fen: makeFen(pos.toSetup()),
      turnColor: pos.turn,
      check: pos.isCheck(),
      movable: {
        color: pos.isEnd() ? undefined : pos.turn,
        free: false,
        dests: chessgroundDests(pos),
        events: { after: onMove },
      },
    });
  };

  const onMove = (orig: Key, dest: Key) => {
    const from = parseSquare(orig);
    const to = parseSquare(dest);
    if (from === undefined || to === undefined) return;

    const pos = gameRef.current;
    const move = pos.isLegal({ from, to })
      ? { from, to }
      : { from, to, promotion: "queen" as const };

    if (!pos.isLegal(move)) return;
    pos.play(move);
    syncBoard();
  };

  useEffect(() => {
    if (!boardRef.current) return;
    apiRef.current = Chessground(boardRef.current, {
      fen: makeFen(gameRef.current.toSetup()),
      turnColor: "white",
      movable: {
        color: "white",
        free: false,
        dests: chessgroundDests(gameRef.current),
        events: { after: onMove },
      },
    });
    return () => {
      apiRef.current?.destroy();
      apiRef.current = null;
    };
  }, []);

  const reset = () => {
    gameRef.current = Chess.default();
    apiRef.current?.set({ lastMove: undefined });
    syncBoard();
  };

  return (
    <main style={{ display: "flex", gap: 24, padding: 24 }}>
      <div ref={boardRef} style={{ width: 500, height: 500 }} />
      <div>
        <h2>{status}</h2>
        <button onClick={reset}>New Game</button>
      </div>
    </main>
  );
}