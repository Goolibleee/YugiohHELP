import { useDroppable } from '@dnd-kit/core';
import { useGameStore } from '../store/gameStore';
import type { CardInstance } from '../types/game';
import CardComponent from './Card';

interface ZoneProps {
  id: string;
  type: string;
  playerId: 1 | 2;
  index: number;
  card: CardInstance | null;
  label?: string;
  count?: number;
  forceFaceDown?: boolean;
  isOpponent?: boolean;
}

export default function Zone({ id, type, playerId, index, card, label, count, forceFaceDown, isOpponent }: ZoneProps) {
  const { isOver, setNodeRef } = useDroppable({
    id,
    data: {
      playerId,
      zone: type,
      index,
    },
  });

  const openPileViewer = useGameStore((s) => s.openPileViewer);
  const isPile = type === 'deck' || type === 'extraDeck' || type === 'graveyard' || type === 'banished';

  const handleZoneClick = () => {
    if (isPile) {
      openPileViewer(playerId, type);
    }
  };

  const isMonsterInDefense = type === 'monsterZones' && card && !card.isAttack;
  const textRot = isOpponent ? 'rotate-180' : '';

  return (
    <div
      ref={setNodeRef}
      onClick={handleZoneClick}
      className={`
        relative rounded-lg border-2 transition-all duration-150
        flex items-center justify-center overflow-hidden
        w-20 h-28 cursor-pointer
        ${isOver ? 'border-accent bg-accent/20 scale-105' : 'border-white/20 bg-zone/50'}
        ${card ? 'border-white/50' : ''}
      `}
      title={label}
    >
      {/* Empty state */}
      {!card && (
        <span className={`text-[10px] text-white/40 font-medium text-center leading-tight px-1 whitespace-pre-line pointer-events-none ${textRot}`}>
          {label || ''}
        </span>
      )}
      
      {/* Card display - always use CardComponent so it's draggable */}
      {card && (
        <div className={isMonsterInDefense ? 'rotate-90' : ''}>
          <CardComponent
            card={card}
            playerId={playerId}
            location={type}
            index={index}
            showFaceUp={!forceFaceDown}
            size="medium"
            isOpponent={isOpponent}
          />
        </div>
      )}

      {/* Count badge for piles */}
      {isPile && count !== undefined && (
        <div className={`absolute -top-1 -right-1 min-w-[20px] h-5 bg-accent text-black text-[10px] font-bold rounded-full flex items-center justify-center px-1 z-10 pointer-events-none ${textRot}`}>
          {count}
        </div>
      )}
    </div>
  );
}