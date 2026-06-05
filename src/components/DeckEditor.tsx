import { useState, useEffect, useCallback, useRef } from 'react';
import { useGameStore } from '../store/gameStore';
import { searchCardsByName, fetchCardByName, fetchArchetypes, fetchCardsByArchetype } from '../services/cardApi';
import type { Card } from '../types/game';

function LazyImg({ src, alt, className }: { src: string; alt: string; className: string }) {
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
    />
  );
}

export default function DeckEditor() {
  const setScreen = useGameStore((s) => s.setScreen);
  const deckEditingPlayer = useGameStore((s) => s.deckEditingPlayer);
  const p1MainDeckNames = useGameStore((s) => s.p1MainDeckNames);
  const p1ExtraDeckNames = useGameStore((s) => s.p1ExtraDeckNames);
  const p2MainDeckNames = useGameStore((s) => s.p2MainDeckNames);
  const p2ExtraDeckNames = useGameStore((s) => s.p2ExtraDeckNames);
  const addCardToDeck = useGameStore((s) => s.addCardToDeck);
  const removeCardFromDeck = useGameStore((s) => s.removeCardFromDeck);

  const mainDeckNames = deckEditingPlayer === 1 ? p1MainDeckNames : p2MainDeckNames;
  const extraDeckNames = deckEditingPlayer === 1 ? p1ExtraDeckNames : p2ExtraDeckNames;

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Card[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [deckCards, setDeckCards] = useState<Map<string, Card>>(new Map());
  const [activeTab, setActiveTab] = useState<'main' | 'extra'>('main');
  const [searchPage, setSearchPage] = useState(0);
  const RESULTS_PER_PAGE = 20;

  // Right panel tabs
  const [rightPanel, setRightPanel] = useState<'search' | 'archetype'>('search');

  // Archetype state
  const [archetypes, setArchetypes] = useState<string[]>([]);
  const [selectedArchetype, setSelectedArchetype] = useState('');
  const [archetypeCards, setArchetypeCards] = useState<Card[]>([]);
  const [isLoadingArchetype, setIsLoadingArchetype] = useState(false);
  const [archetypePage, setArchetypePage] = useState(0);
  const [archetypeFilter, setArchetypeFilter] = useState('');
  const [showArchetypeDropdown, setShowArchetypeDropdown] = useState(false);
  const archetypeDropdownRef = useRef<HTMLDivElement>(null);

  const currentDeckNames = activeTab === 'main' ? mainDeckNames : extraDeckNames;

  // Load deck card data
  useEffect(() => {
    async function loadDeckCards() {
      const uniqueNames = [...new Set([...mainDeckNames, ...extraDeckNames])];
      const cardMap = new Map<string, Card>();
      await Promise.all(
        uniqueNames.map(async (name) => {
          const card = await fetchCardByName(name);
          if (card) cardMap.set(name, card);
        })
      );
      setDeckCards(cardMap);
    }
    loadDeckCards();
  }, [mainDeckNames, extraDeckNames]);

  // Load archetypes list once
  useEffect(() => {
    async function loadArchetypes() {
      const list = await fetchArchetypes();
      setArchetypes(list);
    }
    loadArchetypes();
  }, []);

  // Close archetype dropdown on click outside
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (archetypeDropdownRef.current && !archetypeDropdownRef.current.contains(e.target as Node)) {
        setShowArchetypeDropdown(false);
      }
    }
    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, []);

  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    setSearchPage(0);
    const results = await searchCardsByName(searchQuery);
    setSearchResults(results);
    setIsSearching(false);
  }, [searchQuery]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  const handleArchetypeChange = async (archetype: string) => {
    setSelectedArchetype(archetype);
    setShowArchetypeDropdown(false);
    setArchetypeFilter('');
    if (!archetype) {
      setArchetypeCards([]);
      return;
    }
    setIsLoadingArchetype(true);
    setArchetypePage(0);
    const cards = await fetchCardsByArchetype(archetype);
    setArchetypeCards(cards);
    setIsLoadingArchetype(false);
  };

  const filteredArchetypes = archetypes.filter((a) =>
    a.toLowerCase().includes(archetypeFilter.toLowerCase())
  );

  const CardGrid = ({ cards, page, setPage }: { cards: Card[]; page: number; setPage: (p: number) => void }) => (
    <>
      <div className="flex flex-wrap gap-3">
        {cards
          .slice(page * RESULTS_PER_PAGE, (page + 1) * RESULTS_PER_PAGE)
          .map((card) => (
            <div key={card.id} className="flex flex-col items-center gap-1">
              <div className="w-20 h-28 rounded overflow-hidden">
                <LazyImg
                  src={card.smallImageUrl}
                  alt={card.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-[10px] text-white/60 text-center max-w-20 truncate">
                {card.name}
              </span>
              <div className="flex gap-1">
                <button
                  onClick={() => addCardToDeck(deckEditingPlayer, card.name, false)}
                  className="px-2 py-1 bg-blue-600 text-white text-[10px] font-bold rounded hover:bg-blue-500 active:scale-95 transition-all"
                >
                  + Main
                </button>
                <button
                  onClick={() => addCardToDeck(deckEditingPlayer, card.name, true)}
                  className="px-2 py-1 bg-purple-600 text-white text-[10px] font-bold rounded hover:bg-purple-500 active:scale-95 transition-all"
                >
                  + Extra
                </button>
              </div>
            </div>
          ))}
      </div>

      {cards.length > RESULTS_PER_PAGE && (
        <div className="flex items-center justify-center gap-4 mt-4">
          <button
            onClick={() => setPage(Math.max(0, page - 1))}
            disabled={page === 0}
            className="px-3 py-1 bg-white/10 text-white text-sm rounded hover:bg-white/20 disabled:opacity-30 transition-all"
          >
            ← Prev
          </button>
          <span className="text-white/60 text-sm">
            Page {page + 1} of {Math.ceil(cards.length / RESULTS_PER_PAGE)}
          </span>
          <button
            onClick={() => setPage(Math.min(Math.ceil(cards.length / RESULTS_PER_PAGE) - 1, page + 1))}
            disabled={page >= Math.ceil(cards.length / RESULTS_PER_PAGE) - 1}
            className="px-3 py-1 bg-white/10 text-white text-sm rounded hover:bg-white/20 disabled:opacity-30 transition-all"
          >
            Next →
          </button>
        </div>
      )}
    </>
  );

  return (
    <div className="h-screen flex flex-col bg-black text-white">
      {/* Header */}
      <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-white/10">
        <button
          onClick={() => setScreen('start')}
          className="text-white/60 hover:text-white text-sm"
        >
          ← Back
        </button>
        <h2 className="text-xl font-bold">
          Edit Deck {deckEditingPlayer} ({deckEditingPlayer === 1 ? 'Sky Striker' : 'Junk Synchron'})
        </h2>
        <div className="w-16" />
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left: Decklist */}
        <div className="w-1/2 flex flex-col border-r border-white/10">
          {/* Tabs */}
          <div className="flex border-b border-white/10">
            <button
              onClick={() => setActiveTab('main')}
              className={`flex-1 py-2 text-sm font-bold ${activeTab === 'main' ? 'bg-white/10 text-accent' : 'text-white/50'}`}
            >
              Main Deck ({mainDeckNames.length})
            </button>
            <button
              onClick={() => setActiveTab('extra')}
              className={`flex-1 py-2 text-sm font-bold ${activeTab === 'extra' ? 'bg-white/10 text-accent' : 'text-white/50'}`}
            >
              Extra Deck ({extraDeckNames.length})
            </button>
          </div>

          {/* Card grid */}
          <div className="flex-1 overflow-auto p-4">
            <div className="flex flex-wrap gap-2">
              {currentDeckNames.map((name, i) => {
                const card = deckCards.get(name);
                return (
                  <div key={`${name}-${i}`} className="relative group">
                    <div className="w-14 h-20 rounded overflow-hidden">
                      {card ? (
                        <LazyImg
                          src={card.smallImageUrl}
                          alt={card.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-white/10 flex items-center justify-center text-[8px] text-white/40">
                          {name.slice(0, 12)}...
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => removeCardFromDeck(deckEditingPlayer, name, activeTab === 'extra')}
                      className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Search / Archetype */}
        <div className="w-1/2 flex flex-col">
          {/* Right panel tabs */}
          <div className="flex border-b border-white/10">
            <button
              onClick={() => setRightPanel('search')}
              className={`flex-1 py-2 text-sm font-bold ${rightPanel === 'search' ? 'bg-white/10 text-accent' : 'text-white/50'}`}
            >
              Card Search
            </button>
            <button
              onClick={() => setRightPanel('archetype')}
              className={`flex-1 py-2 text-sm font-bold ${rightPanel === 'archetype' ? 'bg-white/10 text-accent' : 'text-white/50'}`}
            >
              Archetype
            </button>
          </div>

          {rightPanel === 'search' && (
            <>
              {/* Search bar */}
              <div className="p-4 border-b border-white/10 flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Search for cards..."
                  className="flex-1 px-4 py-2 bg-white/10 rounded-lg text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-accent"
                />
                <button
                  onClick={handleSearch}
                  disabled={isSearching}
                  className="px-4 py-2 bg-accent text-black font-bold rounded-lg hover:bg-accent/90 active:scale-95 transition-all disabled:opacity-50"
                >
                  {isSearching ? '...' : 'Search'}
                </button>
              </div>

              {/* Search results */}
              <div className="flex-1 overflow-auto p-4">
                {searchResults.length === 0 && !isSearching && searchQuery && (
                  <p className="text-white/40 text-center py-8">No results found</p>
                )}
                <CardGrid cards={searchResults} page={searchPage} setPage={setSearchPage} />
              </div>
            </>
          )}

          {rightPanel === 'archetype' && (
            <>
              {/* Archetype selector */}
              <div className="p-4 border-b border-white/10" ref={archetypeDropdownRef}>
                <div className="relative">
                  <input
                    type="text"
                    value={selectedArchetype || archetypeFilter}
                    onChange={(e) => {
                      setArchetypeFilter(e.target.value);
                      setShowArchetypeDropdown(true);
                    }}
                    onFocus={() => setShowArchetypeDropdown(true)}
                    placeholder="Type to search archetypes..."
                    className="w-full px-4 py-2 bg-white/10 rounded-lg text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                  {showArchetypeDropdown && (
                    <div className="absolute top-full left-0 right-0 mt-1 max-h-60 overflow-auto bg-gray-800 border border-white/10 rounded-lg z-20 shadow-xl">
                      {filteredArchetypes.length === 0 ? (
                        <div className="px-4 py-2 text-white/40 text-sm">No archetypes found</div>
                      ) : (
                        filteredArchetypes.slice(0, 50).map((a) => (
                          <button
                            key={a}
                            onClick={() => handleArchetypeChange(a)}
                            className="w-full text-left px-4 py-2 text-sm text-white hover:bg-white/10 transition-colors"
                          >
                            {a}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Archetype results */}
              <div className="flex-1 overflow-auto p-4">
                {isLoadingArchetype && (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-8 h-8 border-4 border-accent border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
                {!isLoadingArchetype && selectedArchetype && archetypeCards.length === 0 && (
                  <p className="text-white/40 text-center py-8">No cards found for this archetype</p>
                )}
                {!isLoadingArchetype && archetypeCards.length > 0 && (
                  <CardGrid cards={archetypeCards} page={archetypePage} setPage={setArchetypePage} />
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
