import { DndContext, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import { useGameStore } from '../store/gameStore';
import Playmat from './Playmat';
import TurnSwitch from './TurnSwitch';
import CardDetail from './CardDetail';
import CardContextMenu from './CardContextMenu';
import PileViewer from './PileViewer';

export default function GameBoard() {
  const player1 = useGameStore((s) => s.player1);
  const player2 = useGameStore((s) => s.player2);
  const activePlayer = useGameStore((s) => s.activePlayer);
  const moveCard = useGameStore((s) => s.moveCard);

  // Active player is always on bottom
  const bottomPlayer = activePlayer === 1 ? player1 : player2;
  const topPlayer = activePlayer === 1 ? player2 : player1;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } })
  );

  const handleDragEnd = (event: DragEndEvent) => {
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
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="h-screen flex flex-col bg-black overflow-hidden">
        {/* Top Playmat - Inactive Player */}
        <div className="flex-1 overflow-auto flex flex-col justify-end">
          <Playmat
            player={topPlayer}
            isTop={true}
            isActivePlayer={false}
          />
        </div>

        {/* Middle - Turn Switch */}
        <div className="shrink-0 border-y border-white/10 bg-playmat-dark">
          <TurnSwitch />
        </div>

        {/* Bottom Playmat - Active Player */}
        <div className="flex-1 overflow-auto flex flex-col justify-start">
          <Playmat
            player={bottomPlayer}
            isTop={false}
            isActivePlayer={true}
          />
        </div>

        {/* Overlays */}
        <CardDetail />
        <CardContextMenu />
        <PileViewer />
      </div>
    </DndContext>
  );
}