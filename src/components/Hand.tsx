import { useDroppable } from '@dnd-kit/core';
import type { CardInstance } from '../types/game';
import CardComponent from './Card';

interface HandProps {
  cards: CardInstance[];
  playerId: 1 | 2;
  showFaceUp: boolean;
  isOpponent?: boolean;
}

export default function Hand({ cards, playerId, showFaceUp, isOpponent }: HandProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: `${playerId}-hand`,
    data: {
      playerId,
      zone: 'hand',
      index: null,
    },
  });

  return (
    <div
      ref={setNodeRef}
      className={`flex items-center justify-center gap-2 px-4 py-3 min-h-[140px] transition-all duration-150 ${
        isOver ? 'bg-accent/20 rounded-lg scale-[1.02]' : ''
      }`}
    >
      {cards.length === 0 && (
        <span className={`text-white/30 text-sm ${isOpponent ? 'rotate-180' : ''}`}>No cards in hand</span>
      )}
      {cards.map((card, index) => (
        <CardComponent
          key={card.instanceId}
          card={card}
          playerId={playerId}
          location="hand"
          index={index}
          showFaceUp={showFaceUp}
          size="medium"
          isOpponent={isOpponent}
        />
      ))}
    </div>
  );
}