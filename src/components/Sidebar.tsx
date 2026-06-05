import { useDraggable } from '@dnd-kit/core';
import { useGameStore } from '../store/gameStore';
import { tokenTemplates } from '../data/tokens';
import type { Card } from '../types/game';

function TokenItem({ token, id }: { token: Card; id: string }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id,
    data: {
      type: 'token',
      token,
    },
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`
        w-12 h-16 rounded overflow-hidden cursor-grab select-none
        border-2 border-white/20 hover:border-accent transition-all
        ${isDragging ? 'opacity-50' : 'opacity-100'}
      `}
      title={token.name}
    >
      <img
        src={token.smallImageUrl}
        alt={token.name}
        className="w-full h-full object-cover"
        draggable={false}
      />
    </div>
  );
}

function CounterItem() {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: 'sidebar-counter',
    data: {
      type: 'counter',
    },
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`
        w-10 h-10 rounded-full bg-accent text-black font-bold
        flex items-center justify-center text-lg cursor-grab select-none
        border-2 border-white/20 hover:border-white transition-all
        ${isDragging ? 'opacity-50' : 'opacity-100'}
      `}
      title="Counter"
    >
      +
    </div>
  );
}

export default function Sidebar() {
  const diceRoll = useGameStore((s) => s.diceRoll);
  const rollDice = useGameStore((s) => s.rollDice);

  return (
    <div className="w-16 shrink-0 bg-gray-900 border-r border-white/10 flex flex-col items-center gap-4 py-4 z-40">
      {/* Tokens */}
      <div className="flex flex-col items-center gap-2">
        <span className="text-[10px] text-white/40 font-bold uppercase tracking-wider rotate-180" style={{ writingMode: 'vertical-rl' }}>
          Tokens
        </span>
        <div className="flex flex-col items-center gap-2">
          {tokenTemplates.map((token, i) => (
            <TokenItem key={token.id} token={token} id={`sidebar-token-${i}`} />
          ))}
        </div>
      </div>

      <div className="w-10 h-px bg-white/10" />

      {/* Dice */}
      <div className="flex flex-col items-center gap-2">
        <span className="text-[10px] text-white/40 font-bold uppercase tracking-wider rotate-180" style={{ writingMode: 'vertical-rl' }}>
          Dice
        </span>
        <button
          onClick={rollDice}
          className="w-12 h-12 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 transition-all flex items-center justify-center text-white font-bold text-lg border border-white/10"
          title="Roll dice"
        >
          🎲
        </button>
        {diceRoll !== null && (
          <div className="text-accent font-bold text-lg">{diceRoll}</div>
        )}
      </div>

      <div className="w-10 h-px bg-white/10" />

      {/* Counter */}
      <div className="flex flex-col items-center gap-2">
        <span className="text-[10px] text-white/40 font-bold uppercase tracking-wider rotate-180" style={{ writingMode: 'vertical-rl' }}>
          Counter
        </span>
        <CounterItem />
      </div>
    </div>
  );
}
