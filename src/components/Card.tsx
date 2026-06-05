import { useRef, useEffect } from 'react';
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

  const clickTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (clickTimeoutRef.current) {
        clearTimeout(clickTimeoutRef.current);
      }
    };
  }, []);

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
    // Check for stacks that need click-timeout double-click detection
    const state = useGameStore.getState();
    const isMonsterStack = location === 'monsterZones' && (() => {
      const player = state.player1.id === playerId ? state.player1 : state.player2;
      return player.monsterZones[index ?? 0]?.underneath.length > 0;
    })();
    const isEmzStack = location === 'extraMonsterZone' && state.extraMonsterZones[index ?? 0]?.underneath.length > 0;

    if (isPile || isMonsterStack || isEmzStack) {
      if (clickTimeoutRef.current) {
        clearTimeout(clickTimeoutRef.current);
        clickTimeoutRef.current = null;
        return;
      }
      clickTimeoutRef.current = setTimeout(() => {
        clickTimeoutRef.current = null;
        if (isPile) {
          openPileViewer(playerId, location);
        } else if (isMonsterStack) {
          state.openPileViewer(playerId, 'monsterStack', index);
        } else if (isEmzStack) {
          state.openPileViewer(playerId, 'emzStack', index);
        }
      }, 250);
      return;
    }

    if (isSelected) {
      setSelectedCard(null);
    } else {
      setSelectedCard({ playerId, location, card });
    }
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
      clickTimeoutRef.current = null;
    }
    if (location === 'deck') {
      const state = useGameStore.getState();
      state.drawCards(playerId, 1);
      return;
    }
    if (location === 'extraDeck') {
      return;
    }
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
        <img
          src="https://ms.yugipedia.com//thumb/e/e5/Back-EN.png/400px-Back-EN.png"
          alt="Card Back"
          className="w-full h-full object-cover"
          draggable={false}
        />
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
