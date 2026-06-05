import { useGameStore } from '../store/gameStore';

export default function TurnSwitch() {
  const activePlayer = useGameStore((s) => s.activePlayer);
  const turnCount = useGameStore((s) => s.turnCount);
  const switchTurn = useGameStore((s) => s.switchTurn);
  const drawCards = useGameStore((s) => s.drawCards);

  return (
    <div className="flex flex-col items-center gap-2 py-2">
      <div className="flex items-center gap-4">
        <span className="text-white/60 text-sm font-mono">Turn {turnCount}</span>
        <span className="text-accent font-bold">Player {activePlayer}&apos;s Turn</span>
      </div>
      <div className="flex items-center gap-3">
        <button
          onClick={() => drawCards(activePlayer, 1)}
          className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-500 active:scale-95 transition-all text-sm"
        >
          Draw 1
        </button>
        <button
          onClick={switchTurn}
          className="px-6 py-2 bg-accent text-black font-bold rounded-lg hover:bg-accent/90 active:scale-95 transition-all"
        >
          Switch Turn
        </button>
      </div>
    </div>
  );
}