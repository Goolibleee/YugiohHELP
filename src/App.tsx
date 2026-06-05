import { useEffect, useState } from 'react';
import { useGameStore, cardToInstance } from './store/gameStore';
import { fetchCardsByNames } from './services/cardApi';
import GameBoard from './components/GameBoard';
import StartScreen from './components/StartScreen';
import DeckEditor from './components/DeckEditor';
import './index.css';

let gameInitialized = false;

function GameInitializer() {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const initializeDecks = useGameStore((s) => s.initializeDecks);
  const p1MainDeckNames = useGameStore((s) => s.p1MainDeckNames);
  const p1ExtraDeckNames = useGameStore((s) => s.p1ExtraDeckNames);
  const p2MainDeckNames = useGameStore((s) => s.p2MainDeckNames);
  const p2ExtraDeckNames = useGameStore((s) => s.p2ExtraDeckNames);

  useEffect(() => {
    if (gameInitialized) {
      setLoaded(true);
      return;
    }
    gameInitialized = true;

    async function loadDecks() {
      try {
        const [p1Cards, p2Cards] = await Promise.all([
          fetchCardsByNames([...p1MainDeckNames, ...p1ExtraDeckNames]),
          fetchCardsByNames([...p2MainDeckNames, ...p2ExtraDeckNames]),
        ]);

        const buildInstances = (names: string[], prefix: string) => {
          return names.map((name) => {
            const found = p1Cards.find((c) => c.name === name) ?? p2Cards.find((c) => c.name === name);
            if (!found) return null;
            return { ...cardToInstance(found), instanceId: `${prefix}-${Math.random().toString(36).slice(2)}-${Date.now()}` };
          }).filter((c): c is NonNullable<typeof c> => c !== null);
        };

        const p1Main = buildInstances(p1MainDeckNames, 'p1');
        const p1Extra = buildInstances(p1ExtraDeckNames, 'p1x');
        const p2Main = buildInstances(p2MainDeckNames, 'p2');
        const p2Extra = buildInstances(p2ExtraDeckNames, 'p2x');

        initializeDecks(p1Main, p1Extra, p2Main, p2Extra);
        setLoaded(true);
      } catch (err) {
        setError('Failed to load decks. Check your internet connection.');
        console.error(err);
      }
    }

    loadDecks();
  }, [initializeDecks, p1MainDeckNames, p1ExtraDeckNames, p2MainDeckNames, p2ExtraDeckNames]);

  if (error) {
    return (
      <div className="h-screen flex items-center justify-center bg-black text-white">
        <div className="text-center">
          <h2 className="text-xl font-bold text-red-400 mb-2">Error</h2>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (!loaded) {
    return (
      <div className="h-screen flex items-center justify-center bg-black text-white">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/60">Loading decks...</p>
        </div>
      </div>
    );
  }

  return <GameBoard />;
}

function App() {
  const screen = useGameStore((s) => s.screen);

  if (screen === 'start') return <StartScreen />;
  if (screen === 'deckEditor') return <DeckEditor />;
  return <GameInitializer />;
}

export default App;
