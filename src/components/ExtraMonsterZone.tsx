import { useDroppable } from '@dnd-kit/core';
import type { ExtraMonsterZone as EMZType } from '../types/game';
import CardComponent from './Card';
import { useGameStore } from '../store/gameStore';

interface ExtraMonsterZoneProps {
  zone: EMZType;
  index: number;
  activePlayer: 1 | 2;
}

export default function ExtraMonsterZone({ zone, index, activePlayer }: ExtraMonsterZoneProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: `emz-${index}`,
    data: {
      playerId: activePlayer,
      zone: 'extraMonsterZone',
      index,
    },
  });

  const isControlledByActivePlayer = zone.controllerPlayerId === activePlayer;
  const rotationClass = isControlledByActivePlayer || !zone.controllerPlayerId ? '' : 'rotate-180';

  const handleClick = () => {
    if (zone.underneath.length > 0) {
      useGameStore.getState().openPileViewer(zone.controllerPlayerId ?? activePlayer, 'emzStack', index);
    }
  };

  return (
    <div
      ref={setNodeRef}
      onClick={handleClick}
      className={`
        relative w-20 h-28 rounded-lg border-2 transition-all duration-150
        flex items-center justify-center overflow-hidden
        ${isOver ? 'border-accent bg-accent/20 scale-105' : 'border-purple-500/50 bg-purple-900/30'}
        ${zone.card ? 'border-purple-400' : ''}
      `}
      title="Extra Monster Zone"
    >
      {!zone.card && (
        <span className="text-[10px] text-purple-300/60 font-medium text-center leading-tight px-1">
          EMZ
        </span>
      )}
      {zone.card && (
        <div className={rotationClass}>
          <CardComponent
            card={zone.card}
            playerId={zone.controllerPlayerId ?? 1}
            location="extraMonsterZone"
            index={index}
            showFaceUp={true}
            size="medium"
          />
        </div>
      )}
    </div>
  );
}
