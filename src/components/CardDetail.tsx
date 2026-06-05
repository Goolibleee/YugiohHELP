import { useGameStore } from '../store/gameStore';

export default function CardDetail() {
  const detailCard = useGameStore((s) => s.detailCard);
  const setDetailCard = useGameStore((s) => s.setDetailCard);

  if (!detailCard) return null;

  return (
    <div
      className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4"
      onClick={() => setDetailCard(null)}
    >
      <div
        className="bg-gray-900 rounded-xl p-4 max-w-sm w-full border border-white/20"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={detailCard.imageUrl}
          alt={detailCard.name}
          className="w-full rounded-lg mb-3"
        />
        <h3 className="text-white font-bold text-lg mb-1">{detailCard.name}</h3>
        <div className="flex gap-2 text-xs text-white/60 mb-2">
          <span>{detailCard.type}</span>
          {detailCard.attribute && <span>{detailCard.attribute}</span>}
          {detailCard.level && <span>LV {detailCard.level}</span>}
        </div>
        {(detailCard.atk !== undefined || detailCard.def !== undefined) && (
          <div className="flex gap-4 text-sm font-mono text-accent mb-2">
            {detailCard.atk !== undefined && <span>ATK {detailCard.atk}</span>}
            {detailCard.def !== undefined && <span>DEF {detailCard.def}</span>}
          </div>
        )}
        <p className="text-white/80 text-sm leading-relaxed max-h-40 overflow-y-auto">
          {detailCard.desc}
        </p>
        <button
          onClick={() => setDetailCard(null)}
          className="mt-4 w-full py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white text-sm transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
}