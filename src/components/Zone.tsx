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
  counters?: number;
}

function MonsterSubZone({
  parentId,
  playerId,
  zoneIndex,
  subZone,
  label,
  isOpponent,
}: {
  parentId: string;
  playerId: 1 | 2;
  zoneIndex: number;
  subZone: string;
  label: string;
  isOpponent?: boolean;
}) {
  const { isOver, setNodeRef } = useDroppable({
    id: `${parentId}-${subZone}`,
    data: {
      playerId,
      zone: 'monsterZones',
      index: zoneIndex,
      subZone,
    },
  });

  return (
    <div
      ref={setNodeRef}
      className={`flex-1 flex items-center justify-center border-b border-white/10 last:border-b-0 transition-colors duration-150 ${
        isOver ? 'bg-accent/30' : ''
      }`}
    >
      {isOver && (
        <span className={`text-[9px] text-white font-bold text-center px-1 ${isOpponent ? 'rotate-180' : ''}`}>
          {label}
        </span>
      )}
    </div>
  );
}

function SpellTrapSubZone({
  parentId,
  playerId,
  zoneIndex,
  subZone,
  label,
  isOpponent,
}: {
  parentId: string;
  playerId: 1 | 2;
  zoneIndex: number;
  subZone: string;
  label: string;
  isOpponent?: boolean;
}) {
  const { isOver, setNodeRef } = useDroppable({
    id: `${parentId}-${subZone}`,
    data: {
      playerId,
      zone: 'spellTrapZones',
      index: zoneIndex,
      subZone,
    },
  });

  return (
    <div
      ref={setNodeRef}
      className={`flex-1 flex items-center justify-center border-b border-white/10 last:border-b-0 transition-colors duration-150 ${
        isOver ? 'bg-accent/30' : ''
      }`}
    >
      {isOver && (
        <span className={`text-[9px] text-white font-bold text-center px-1 ${isOpponent ? 'rotate-180' : ''}`}>
          {label}
        </span>
      )}
    </div>
  );
}

export default function Zone({ id, type, playerId, index, card, label, count, forceFaceDown, isOpponent, counters = 0 }: ZoneProps) {
  const hasSubZones = type === 'monsterZones' || type === 'spellTrapZones';

  const { isOver, setNodeRef } = useDroppable({
    id,
    data: {
      playerId,
      zone: type,
      index,
    },
    disabled: hasSubZones && !card,
  });

  const openPileViewer = useGameStore((s) => s.openPileViewer);
  const decrementCounter = useGameStore((s) => s.decrementCounter);
  const isPile = type === 'deck' || type === 'extraDeck' || type === 'graveyard' || type === 'banished';

  const handleZoneClick = () => {
    if (isPile) {
      openPileViewer(playerId, type);
    }
  };

  const handleCounterClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    decrementCounter(playerId, type, index);
  };

  const isMonsterInDefense = type === 'monsterZones' && card && !card.isAttack;
  const textRot = isOpponent ? 'rotate-180' : '';

  // For monster/spell zones, respect the card's actual isFaceUp state
  const showCardFaceUp =
    type === 'monsterZones' || type === 'spellTrapZones'
      ? (card?.isFaceUp ?? true)
      : !forceFaceDown;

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
      {/* Empty state label for non-sub-zone zones */}
      {!card && !hasSubZones && (
        <span className={`text-[10px] text-white/40 font-medium text-center leading-tight px-1 whitespace-pre-line pointer-events-none ${textRot}`}>
          {label || ''}
        </span>
      )}

      {/* Sub-zone hit boxes for empty monster/spell zones */}
      {!card && type === 'monsterZones' && (
        <div className="absolute inset-0 flex flex-col">
          <MonsterSubZone parentId={id} playerId={playerId} zoneIndex={index} subZone="atkUp" label="ATK UP" isOpponent={isOpponent} />
          <MonsterSubZone parentId={id} playerId={playerId} zoneIndex={index} subZone="defUp" label="DEF UP" isOpponent={isOpponent} />
          <MonsterSubZone parentId={id} playerId={playerId} zoneIndex={index} subZone="defDown" label="DEF DOWN" isOpponent={isOpponent} />
        </div>
      )}

      {!card && type === 'spellTrapZones' && (
        <div className="absolute inset-0 flex flex-col">
          <SpellTrapSubZone parentId={id} playerId={playerId} zoneIndex={index} subZone="faceUp" label="UP" isOpponent={isOpponent} />
          <SpellTrapSubZone parentId={id} playerId={playerId} zoneIndex={index} subZone="faceDown" label="DOWN" isOpponent={isOpponent} />
        </div>
      )}

      {/* Card display - always use CardComponent so it's draggable */}
      {card && (
        <div className={isMonsterInDefense ? 'rotate-90' : ''}>
          <CardComponent
            card={card}
            playerId={playerId}
            location={type}
            index={index}
            showFaceUp={showCardFaceUp}
            size="medium"
            isOpponent={isOpponent}
          />
        </div>
      )}

      {/* Counter badge */}
      {counters > 0 && (
        <button
          onClick={handleCounterClick}
          className={`absolute -bottom-1 -right-1 min-w-[20px] h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 z-10 pointer-events-auto hover:bg-red-400 transition-colors ${textRot}`}
          title="Click to remove 1 counter"
        >
          {counters}
        </button>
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
