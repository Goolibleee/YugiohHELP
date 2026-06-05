import { useGameStore } from '../store/gameStore';

export default function StartScreen() {
  const setScreen = useGameStore((s) => s.setScreen);
  const setDeckEditingPlayer = useGameStore((s) => s.setDeckEditingPlayer);

  return (
    <div className="h-screen flex flex-col items-center justify-center bg-black text-white gap-6">
      <h1 className="text-4xl font-bold text-accent mb-8">YugiohHELP</h1>
      <button
        onClick={() => setScreen('game')}
        className="px-8 py-3 bg-accent text-black font-bold rounded-lg hover:bg-accent/90 active:scale-95 transition-all text-lg"
      >
        Start Game
      </button>
      <div className="flex gap-4">
        <button
          onClick={() => { setDeckEditingPlayer(1); setScreen('deckEditor'); }}
          className="px-6 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-500 active:scale-95 transition-all"
        >
          Edit Deck 1
        </button>
        <button
          onClick={() => { setDeckEditingPlayer(2); setScreen('deckEditor'); }}
          className="px-6 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-500 active:scale-95 transition-all"
        >
          Edit Deck 2
        </button>
      </div>
    </div>
  );
}
