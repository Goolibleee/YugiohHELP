import { useDraggable } from '@dnd-kit/core';
import type { CardInstance } from '../types/game';
import { useGameStore } from '../store/gameStore';

interface CardProps {
  card: CardInstance;
  playerId: 1 | 2;
  location: string;
  index?: number;
  showFaceUp: boolean;
  size?: 'small' | 'medium' | 'large';
  isOpponent?: boolean;
}

export default function Card({ card, playerId, location, index = 0, showFaceUp, size = 'medium', isOpponent }: CardProps) {
  const setDetailCard = useGameStore((s) => s.setDetailCard);
  const setSelectedCard = useGameStore((s) => s.setSelectedCard);
  const selectedCard = useGameStore((s) => s.selectedCard);
  const openPileViewer = useGameStore((s) => s.openPileViewer);

  const isPile = location === 'deck' || location === 'extraDeck' || location === 'graveyard' || location === 'banished';

  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `${playerId}-${location}-${card.instanceId}`,
    data: {
      card,
      playerId,
      location,
      index,
    },
  });

  const isSelected = selectedCard?.card.instanceId === card.instanceId;

  const sizeClasses = {
    small: 'w-14 h-20',
    medium: 'w-20 h-28',
    large: 'w-32 h-44',
  };

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: isDragging ? 50 : undefined }
    : undefined;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isPile) {
      openPileViewer(playerId, location);
    } else {
      if (isSelected) {
        setSelectedCard(null);
      } else {
        setSelectedCard({ playerId, location, card });
      }
    }
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDetailCard(card);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const setContextMenu = useGameStore.getState().setContextMenu;
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      card,
      playerId,
      location,
      index: index ?? null,
    });
  };

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onContextMenu={handleContextMenu}
      style={style}
      className={`
        ${sizeClasses[size]}
        relative rounded-lg overflow-hidden cursor-pointer select-none
        transition-all duration-150
        ${isSelected ? 'ring-2 ring-accent ring-offset-2 ring-offset-black' : ''}
        ${isDragging ? 'opacity-50' : 'opacity-100'}
        hover:scale-105 hover:z-10
      `}
    >
      {showFaceUp ? (
        <img
          src={card.smallImageUrl}
          alt={card.name}
          className="w-full h-full object-cover"
          draggable={false}
        />
      ) : (
        <div className="w-full h-full bg-card-back border-2 border-blue-900 rounded-lg flex items-center justify-center">
          <div className="w-10 h-14 border border-blue-700 rounded opacity-50" />
        </div>
      )}
      
      {/* Position indicator for monsters */}
      {!card.isAttack && showFaceUp && card.type?.includes('Monster') && (
        <div className={`absolute bottom-0 left-0 right-0 bg-black/70 text-white text-[8px] py-0.5 text-center ${isOpponent ? 'rotate-180' : ''}`}>
          DEF
        </div>
      )}
    </div>
  );
}