import { useState } from 'react';
import { DndContext, DragOverlay, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { useGameStore } from '../store/gameStore';
import type { CardInstance, PlayerState } from '../types/game';
import Zone from './Zone';
import Hand from './Hand';
import TempHand from './TempHand';
import TurnSwitch from './TurnSwitch';
import CardDetail from './CardDetail';
import CardContextMenu from './CardContextMenu';
import PileViewer from './PileViewer';
import ExtraMonsterZone from './ExtraMonsterZone';
import CardComponent from './Card';

function PlayerInfo({ player, isActive }: { player: PlayerState; isActive: boolean }) {
  return (
    <div className="flex items-center justify-between w-full px-4">
      <div className="flex items-center gap-3">
        <div className={`w-3 h-3 rounded-full ${isActive ? 'bg-accent animate-pulse' : 'bg-white/20'}`} />
        <span className="font-bold text-white">{player.name}</span>
      </div>
      <div className="flex items-center gap-4 text-sm">
        <span className="text-accent font-mono font-bold text-lg">{player.lifePoints}</span>
        <span className="text-white/50">LP</span>
      </div>
    </div>
  );
}

function PlayerZones({ player }: { player: PlayerState }) {
  const gyTop = player.graveyard.length > 0 ? player.graveyard[player.graveyard.length - 1] : null;
  const banishedTop = player.banished.length > 0 ? player.banished[player.banished.length - 1] : null;
  const deckTop = player.deck.length > 0 ? player.deck[0] : null;
  const extraTop = player.extraDeck.length > 0 ? player.extraDeck[0] : null;

  return (
    <div className="flex items-start gap-4">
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
        <div className="flex gap-2">
          {player.spellTrapZones.map((zone, i) => (
            <Zone
              key={zone.id}
              id={`${player.id}-spell-${i}`}
              type="spellTrapZones"
              playerId={player.id}
              index={i}
              card={zone.card}
            />
          ))}
        </div>
        <div className="flex gap-2">
          {player.monsterZones.map((zone, i) => (
            <Zone
              key={zone.id}
              id={`${player.id}-monster-${i}`}
              type="monsterZones"
              playerId={player.id}
              index={i}
              card={zone.card}
            />
          ))}
        </div>
      </div>

      {/* Right Column: GY + Banished side by side, Deck below */}
      <div className="flex flex-col gap-2">
        <div className="flex gap-2">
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
  );
}

export default function GameBoard() {
  const player1 = useGameStore((s) => s.player1);
  const player2 = useGameStore((s) => s.player2);
  const activePlayer = useGameStore((s) => s.activePlayer);
  const extraMonsterZones = useGameStore((s) => s.extraMonsterZones);
  const moveCard = useGameStore((s) => s.moveCard);
  const [activeDrag, setActiveDrag] = useState<{ card: CardInstance; playerId: 1 | 2; location: string; index: number } | null>(null);

  // Active player is always on bottom
  const bottomPlayer = activePlayer === 1 ? player1 : player2;
  const topPlayer = activePlayer === 1 ? player2 : player1;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current as any;
    if (data?.card) {
      setActiveDrag({
        card: data.card,
        playerId: data.playerId,
        location: data.location,
        index: data.index ?? 0,
      });
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDrag(null);
    const { active, over } = event;
    if (!over) return;

    const activeData = active.data.current as any;
    const overData = over.data.current as any;

    if (!activeData || !overData) return;

    moveCard(
      activeData.playerId,
      activeData.location,
      activeData.index ?? null,
      overData.playerId,
      overData.zone,
      overData.index ?? null
    );
  };

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="h-screen flex flex-col bg-black overflow-hidden">
        {/* TOP: Inactive Player (rotated 180°) */}
        <div className="flex-1 overflow-hidden rotate-180 flex flex-col items-center gap-2 p-3">
          {/* Hand + TempHand */}
          <div className="flex items-start justify-center gap-3 w-full">
            <Hand cards={topPlayer.hand} playerId={topPlayer.id} showFaceUp={false} />
            <TempHand cards={topPlayer.tempHand} playerId={topPlayer.id} />
          </div>
          {/* Info */}
          <PlayerInfo player={topPlayer} isActive={false} />
          {/* Zones */}
          <PlayerZones player={topPlayer} />
        </div>

        {/* CENTER: Extra Monster Zones + Turn Switch */}
        <div className="shrink-0 flex flex-col items-center gap-1 py-1 bg-black">
          <div className="flex justify-center gap-2">
            <ExtraMonsterZone zone={extraMonsterZones[0]} index={0} activePlayer={activePlayer} />
            <ExtraMonsterZone zone={extraMonsterZones[1]} index={1} activePlayer={activePlayer} />
          </div>
          <TurnSwitch />
        </div>

        {/* BOTTOM: Active Player */}
        <div className="flex-1 overflow-hidden flex flex-col items-center gap-2 p-3">
          {/* Zones */}
          <PlayerZones player={bottomPlayer} />
          {/* Info */}
          <PlayerInfo player={bottomPlayer} isActive={true} />
          {/* TempHand + Hand */}
          <div className="flex items-start justify-center gap-3 w-full">
            <TempHand cards={bottomPlayer.tempHand} playerId={bottomPlayer.id} />
            <Hand cards={bottomPlayer.hand} playerId={bottomPlayer.id} showFaceUp={true} />
          </div>
        </div>

        {/* Overlays */}
        <CardDetail />
        <CardContextMenu />
        <PileViewer />
        <DragOverlay dropAnimation={null}>
          {activeDrag ? (
            <CardComponent
              card={activeDrag.card}
              playerId={activeDrag.playerId}
              location={activeDrag.location}
              index={activeDrag.index}
              showFaceUp={true}
              size="medium"
            />
          ) : null}
        </DragOverlay>
      </div>
    </DndContext>
  );
}
