import type { PlayerState } from '../types/game';
import Zone from './Zone';
import Hand from './Hand';
import TempHand from './TempHand';

interface PlaymatProps {
  player: PlayerState;
  isTop: boolean;
  isActivePlayer: boolean;
}

export default function Playmat({ player, isTop, isActivePlayer }: PlaymatProps) {
  // For the top (inactive) player, we reverse the horizontal order of zones
  const reversedMonsterZones = isTop ? [...player.monsterZones].reverse() : player.monsterZones;
  const reversedSpellTrapZones = isTop ? [...player.spellTrapZones].reverse() : player.spellTrapZones;

  // Top card of GY and Banished (most recently added = last in array)
  const gyTop = player.graveyard.length > 0 ? player.graveyard[player.graveyard.length - 1] : null;
  const banishedTop = player.banished.length > 0 ? player.banished[player.banished.length - 1] : null;

  // Top card of Deck and Extra Deck
  const deckTop = player.deck.length > 0 ? player.deck[0] : null;
  const extraTop = player.extraDeck.length > 0 ? player.extraDeck[0] : null;

  return (
    <div className={`flex flex-col ${isTop ? 'flex-col-reverse' : ''} items-center gap-2 p-3 rounded-xl bg-playmat-dark border border-white/10`}>
      {/* Player Info */}
      <div className="flex items-center justify-between w-full px-4">
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${isActivePlayer ? 'bg-accent animate-pulse' : 'bg-white/20'}`} />
          <span className="font-bold text-white">{player.name}</span>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-accent font-mono font-bold text-lg">{player.lifePoints}</span>
          <span className="text-white/50">LP</span>
        </div>
      </div>

      {/* Field Zones */}
      <div className={`flex items-start gap-4 ${isTop ? 'flex-row-reverse' : ''}`}>
        {/* Left Column: Field Zone above Extra Deck */}
        <div className="flex flex-col gap-2">
          <Zone
            id={`${player.id}-field`}
            type="fieldZone"
            playerId={player.id}
            index={0}
            card={player.fieldZone.card}
            label="Field"
          />
          <Zone
            id={`${player.id}-extra`}
            type="extraDeck"
            playerId={player.id}
            index={0}
            card={extraTop}
            label="Extra"
            count={player.extraDeck.length}
            forceFaceDown
          />
        </div>

        {/* Center: Spell/Trap row above Monster row */}
        <div className="flex flex-col gap-2">
          <div className={`flex gap-2 ${isTop ? 'flex-row-reverse' : ''}`}>
            {reversedSpellTrapZones.map((zone, i) => {
              const actualIndex = isTop ? player.spellTrapZones.length - 1 - i : i;
              return (
                <Zone
                  key={zone.id}
                  id={`${player.id}-spell-${actualIndex}`}
                  type="spellTrapZones"
                  playerId={player.id}
                  index={actualIndex}
                  card={zone.card}
                />
              );
            })}
          </div>
          <div className={`flex gap-2 ${isTop ? 'flex-row-reverse' : ''}`}>
            {reversedMonsterZones.map((zone, i) => {
              const actualIndex = isTop ? player.monsterZones.length - 1 - i : i;
              return (
                <Zone
                  key={zone.id}
                  id={`${player.id}-monster-${actualIndex}`}
                  type="monsterZones"
                  playerId={player.id}
                  index={actualIndex}
                  card={zone.card}
                />
              );
            })}
          </div>
        </div>

        {/* Right Column: GY + Banished side by side, Deck below */}
        <div className="flex flex-col gap-2">
          <div className={`flex gap-2 ${isTop ? 'flex-row-reverse' : ''}`}>
            <Zone
              id={`${player.id}-gy`}
              type="graveyard"
              playerId={player.id}
              index={0}
              card={gyTop}
              label="GY"
              count={player.graveyard.length}
            />
            <Zone
              id={`${player.id}-banished`}
              type="banished"
              playerId={player.id}
              index={0}
              card={banishedTop}
              label="Banished"
              count={player.banished.length}
            />
          </div>
          <Zone
            id={`${player.id}-deck`}
            type="deck"
            playerId={player.id}
            index={0}
            card={deckTop}
            label="Deck"
            count={player.deck.length}
            forceFaceDown
          />
        </div>
      </div>

      {/* Hand + Search Results side by side */}
      <div className="flex items-start justify-center gap-3 w-full">
        <TempHand
          cards={player.tempHand}
          playerId={player.id}
        />
        <Hand
          cards={player.hand}
          playerId={player.id}
          showFaceUp={isActivePlayer}
        />
      </div>
    </div>
  );
}