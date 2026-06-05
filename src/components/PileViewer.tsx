import { useRef, useEffect } from 'react';
import { useGameStore } from '../store/gameStore';
import type { CardInstance } from '../types/game';

// Simple display-only card image (no drag, no click handlers)
function CardDisplay({ card, size = 'medium' }: { card: CardInstance; size?: 'small' | 'medium' | 'large' }) {
  const sizeClasses = {
    small: 'w-14 h-20',
    medium: 'w-20 h-28',
    large: 'w-32 h-44',
  };

  return (
    <div className={`${sizeClasses[size]} relative rounded-lg overflow-hidden`}>
      {card.isFaceUp ? (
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
    </div>
  );
}

function PileCard({
  card,
  onMoveToTempHand,
}: {
  card: CardInstance;
  onMoveToTempHand: () => void;
}) {
  const clickTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (clickTimeoutRef.current) {
        clearTimeout(clickTimeoutRef.current);
      }
    };
  }, []);

  const handleClick = () => {
    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
      clickTimeoutRef.current = null;
      return;
    }
    clickTimeoutRef.current = setTimeout(() => {
      clickTimeoutRef.current = null;
      onMoveToTempHand();
    }, 250);
  };

  const handleDoubleClick = () => {
    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
      clickTimeoutRef.current = null;
    }
    useGameStore.getState().setDetailCard(card);
  };

  return (
    <div
      className="cursor-pointer hover:scale-105 transition-transform p-0 inline-block"
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      title="Click to add to search results, double-click to view details"
    >
      <CardDisplay card={card} size="medium" />
    </div>
  );
}

export default function PileViewer() {
  const pileViewer = useGameStore((s) => s.pileViewer);
  const closePileViewer = useGameStore((s) => s.closePileViewer);
  const moveToTempHand = useGameStore((s) => s.moveToTempHand);
  const player1 = useGameStore((s) => s.player1);
  const player2 = useGameStore((s) => s.player2);

  if (!pileViewer) return null;

  const player = pileViewer.playerId === 1 ? player1 : player2;
  let cards: CardInstance[] = [];
  let title = '';

  switch (pileViewer.zone) {
    case 'deck':
      cards = player.deck;
      title = 'Deck';
      break;
    case 'graveyard':
      cards = player.graveyard;
      title = 'Graveyard';
      break;
    case 'banished':
      cards = player.banished;
      title = 'Banished';
      break;
    case 'extraDeck':
      cards = player.extraDeck;
      title = 'Extra Deck';
      break;
    case 'monsterStack': {
      const zone = player.monsterZones[pileViewer.index ?? 0];
      if (!zone?.card) return null;
      cards = [zone.card, ...zone.underneath];
      title = 'Monster Stack';
      break;
    }
    case 'emzStack': {
      const emz = useGameStore.getState().extraMonsterZones[pileViewer.index ?? 0];
      if (!emz?.card) return null;
      cards = [emz.card, ...emz.underneath];
      title = 'EMZ Stack';
      break;
    }
    default:
      return null;
  }

  return (
    <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
      <div
        className="bg-gray-900 rounded-xl p-6 max-w-4xl w-full max-h-[85vh] flex flex-col border border-white/20"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-white font-bold text-xl">
            {player.name}&apos;s {title}{' '}
            <span className="text-accent">({cards.length})</span>
          </h2>
          <button
            onClick={closePileViewer}
            className="text-white/60 hover:text-white text-2xl leading-none px-2"
          >
            &times;
          </button>
        </div>

        <div className="flex-1 overflow-auto">
          {cards.length === 0 ? (
            <p className="text-white/40 text-center py-8">No cards in {title}</p>
          ) : (
            <div className="flex flex-wrap gap-3 content-start">
              {cards.map((card) => (
                <PileCard
                  key={card.instanceId}
                  card={card}
                  onMoveToTempHand={() => {
                    if (pileViewer.zone === 'monsterStack') {
                      moveToTempHand(pileViewer.playerId, 'monsterZones', card.instanceId);
                    } else if (pileViewer.zone === 'emzStack') {
                      moveToTempHand(pileViewer.playerId, 'extraMonsterZone', card.instanceId);
                    } else {
                      moveToTempHand(pileViewer.playerId, pileViewer.zone, card.instanceId);
                    }
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <p className="text-white/40 text-sm text-center mt-4">
          Click a card to add it to your search results · Double-click to view details
        </p>
      </div>
    </div>
  );
}
