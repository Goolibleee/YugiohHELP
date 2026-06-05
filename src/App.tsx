import { useEffect, useState } from 'react';
import { useGameStore, cardToInstance } from './store/gameStore';
import { fetchCardsByNames } from './services/cardApi';
import { skyStrikerDeck, skyStrikerExtra, junkSynchronDeck, junkSynchronExtra } from './data/decklists';
import GameBoard from './components/GameBoard';
import './index.css';

let globalInitialized = false;

function AppInitializer({ children }: { children: React.ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const initializeDecks = useGameStore((s) => s.initializeDecks);

  useEffect(() => {
    if (globalInitialized) return;
    globalInitialized = true;

    async function loadDecks() {
      try {
        const [p1Cards, p2Cards] = await Promise.all([
          fetchCardsByNames([...skyStrikerDeck, ...skyStrikerExtra]),
          fetchCardsByNames([...junkSynchronDeck, ...junkSynchronExtra]),
        ]);

        // Build P1 main deck
        const p1Main: ReturnType<typeof cardToInstance>[] = [];
        skyStrikerDeck.forEach((name) => {
          const found = p1Cards.find((c) => c.name === name);
          if (found) {
            p1Main.push({ ...cardToInstance(found), instanceId: `p1-${Math.random().toString(36).slice(2)}-${Date.now()}` });
          }
        });

        // Build P1 extra deck
        const p1Extra: ReturnType<typeof cardToInstance>[] = [];
        skyStrikerExtra.forEach((name) => {
          const found = p1Cards.find((c) => c.name === name);
          if (found) {
            p1Extra.push({ ...cardToInstance(found), instanceId: `p1x-${Math.random().toString(36).slice(2)}-${Date.now()}` });
          }
        });

        // Build P2 main deck
        const p2Main: ReturnType<typeof cardToInstance>[] = [];
        junkSynchronDeck.forEach((name) => {
          const found = p2Cards.find((c) => c.name === name);
          if (found) {
            p2Main.push({ ...cardToInstance(found), instanceId: `p2-${Math.random().toString(36).slice(2)}-${Date.now()}` });
          }
        });

        // Build P2 extra deck
        const p2Extra: ReturnType<typeof cardToInstance>[] = [];
        junkSynchronExtra.forEach((name) => {
          const found = p2Cards.find((c) => c.name === name);
          if (found) {
            p2Extra.push({ ...cardToInstance(found), instanceId: `p2x-${Math.random().toString(36).slice(2)}-${Date.now()}` });
          }
        });

        initializeDecks(p1Main, p1Extra, p2Main, p2Extra);
        setLoaded(true);
      } catch (err) {
        setError('Failed to load decks. Check your internet connection.');
        console.error(err);
      }
    }

    loadDecks();
  }, [initializeDecks]);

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

  return <>{children}</>;
}

function App() {
  return (
    <AppInitializer>
      <GameBoard />
    </AppInitializer>
  );
}

export default App;