import { useDroppable } from '@dnd-kit/core';
import type { CardInstance } from '../types/game';
import CardComponent from './Card';

interface TempHandProps {
  cards: CardInstance[];
  playerId: 1 | 2;
  isOpponent?: boolean;
}

export default function TempHand({ cards, playerId, isOpponent }: TempHandProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: `${playerId}-tempHand`,
    data: {
      playerId,
      zone: 'tempHand',
      index: null,
    },
  });

  return (
    <div
      ref={setNodeRef}
      className={`flex items-center justify-center gap-2 px-4 py-2 min-h-[100px] border-2 border-dashed border-accent/40 rounded-xl bg-accent/5 transition-all duration-150 ${
        isOver ? 'bg-accent/20 scale-[1.02] border-accent' : ''
      }`}
    >
      {cards.length === 0 && (
        <span className={`text-accent/50 text-sm font-medium ${isOpponent ? 'rotate-180' : ''}`}>Search Results</span>
      )}
      {cards.map((card, index) => (
        <CardComponent
          key={card.instanceId}
          card={card}
          playerId={playerId}
          location="tempHand"
          index={index}
          showFaceUp={true}
          size="medium"
          isOpponent={isOpponent}
        />
      ))}
    </div>
  );
}