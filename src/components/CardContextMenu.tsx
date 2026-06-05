import { useEffect } from 'react';
import { useGameStore } from '../store/gameStore';

export default function CardContextMenu() {
  const contextMenu = useGameStore((s) => s.contextMenu);
  const setContextMenu = useGameStore((s) => s.setContextMenu);
  const setCardFaceUp = useGameStore((s) => s.setCardFaceUp);
  const setCardAttack = useGameStore((s) => s.setCardAttack);
  const sendToGraveyard = useGameStore((s) => s.sendToGraveyard);

  useEffect(() => {
    const handleClick = () => setContextMenu(null);
    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, [setContextMenu]);

  if (!contextMenu) return null;

  const isMonster = contextMenu.card.type?.includes('Monster');
  const isField = contextMenu.location === 'monsterZones' || contextMenu.location === 'spellTrapZones' || contextMenu.location === 'fieldZone' || contextMenu.location === 'extraMonsterZone';

  return (
    <div
      className="fixed z-[60] bg-gray-800 border border-white/20 rounded-lg shadow-xl py-1 min-w-[180px]"
      style={{ left: contextMenu.x, top: contextMenu.y }}
      onClick={(e) => e.stopPropagation()}
    >
      {isField && (
        <>
          {isMonster && (
            <button
              onClick={() => {
                setCardAttack(contextMenu.playerId, contextMenu.location, contextMenu.index, !contextMenu.card.isAttack);
                setContextMenu(null);
              }}
              className="w-full text-left px-3 py-2 text-sm text-white hover:bg-white/10 transition-colors"
            >
              Toggle Position ({contextMenu.card.isAttack ? 'ATK → DEF' : 'DEF → ATK'})
            </button>
          )}
          <button
            onClick={() => {
              setCardFaceUp(contextMenu.playerId, contextMenu.location, contextMenu.index, !contextMenu.card.isFaceUp);
              setContextMenu(null);
            }}
            className="w-full text-left px-3 py-2 text-sm text-white hover:bg-white/10 transition-colors"
          >
            Flip Card ({contextMenu.card.isFaceUp ? 'Face Down' : 'Face Up'})
          </button>
          <div className="border-t border-white/10 my-1" />
        </>
      )}
      <button
        onClick={() => {
          sendToGraveyard(contextMenu.playerId, contextMenu.location, contextMenu.index);
          setContextMenu(null);
        }}
        className="w-full text-left px-3 py-2 text-sm text-red-400 hover:bg-white/10 transition-colors"
      >
        Send to Graveyard
      </button>
    </div>
  );
}