import { create } from 'zustand';
import type { Card, CardInstance, PlayerState, Zone, ExtraMonsterZone } from '../types/game';
import { shuffle } from '../utils/shuffle';

let instanceCounter = 0;

function createInstanceId(): string {
  return `card-${++instanceCounter}-${Date.now()}`;
}

export function cardToInstance(card: Card): CardInstance {
  return {
    ...card,
    cardId: card.id,
    instanceId: createInstanceId(),
    isFaceUp: true,
    isAttack: true,
  };
}

function createEmptyZones(type: 'monster' | 'spellTrap', count: number): Zone[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${type}-${i}`,
    type,
    card: null,
  }));
}

function createEmptyEMZs(): ExtraMonsterZone[] {
  return [
    { id: 'emz-0', card: null, controllerPlayerId: null },
    { id: 'emz-1', card: null, controllerPlayerId: null },
  ];
}

function createPlayerState(id: 1 | 2, name: string): PlayerState {
  return {
    id,
    name,
    lifePoints: 8000,
    hand: [],
    tempHand: [],
    deck: [],
    graveyard: [],
    banished: [],
    extraDeck: [],
    monsterZones: createEmptyZones('monster', 5),
    spellTrapZones: createEmptyZones('spellTrap', 5),
    fieldZone: { id: 'field', type: 'field', card: null },
  };
}

interface GameStore {
  player1: PlayerState;
  player2: PlayerState;
  activePlayer: 1 | 2;
  turnCount: number;
  extraMonsterZones: ExtraMonsterZone[];
  selectedCard: { playerId: 1 | 2; location: string; card: CardInstance } | null;
  detailCard: CardInstance | null;
  contextMenu: { x: number; y: number; card: CardInstance; playerId: 1 | 2; location: string; index: number | null } | null;
  pileViewer: { playerId: 1 | 2; zone: string } | null;

  initializeDecks: (p1Main: CardInstance[], p1Extra: CardInstance[], p2Main: CardInstance[], p2Extra: CardInstance[]) => void;
  drawCards: (playerId: 1 | 2, count: number) => void;
  switchTurn: () => void;
  moveCard: (
    fromPlayer: 1 | 2,
    fromZone: string,
    fromIndex: number | null,
    toPlayer: 1 | 2,
    toZone: string,
    toIndex: number | null
  ) => void;
  setCardFaceUp: (playerId: 1 | 2, zone: string, index: number | null, faceUp: boolean) => void;
  setCardAttack: (playerId: 1 | 2, zone: string, index: number | null, isAttack: boolean) => void;
  setSelectedCard: (selection: { playerId: 1 | 2; location: string; card: CardInstance } | null) => void;
  setDetailCard: (card: CardInstance | null) => void;
  setContextMenu: (menu: { x: number; y: number; card: CardInstance; playerId: 1 | 2; location: string; index: number | null } | null) => void;
  openPileViewer: (playerId: 1 | 2, zone: string) => void;
  closePileViewer: () => void;
  moveToTempHand: (playerId: 1 | 2, zone: string, cardInstanceId: string) => void;
  sendToGraveyard: (playerId: 1 | 2, zone: string, index: number | null) => void;
}

function getPlayer(state: GameStore, id: 1 | 2): PlayerState {
  return id === 1 ? state.player1 : state.player2;
}

function setPlayer(_state: GameStore, id: 1 | 2, player: PlayerState): Partial<GameStore> {
  return id === 1 ? { player1: player } : { player2: player };
}

function getZoneArray(player: PlayerState, zone: string): (Zone | CardInstance | null)[] | null {
  if (zone === 'hand') return player.hand;
  if (zone === 'tempHand') return player.tempHand;
  if (zone === 'deck') return player.deck;
  if (zone === 'graveyard') return player.graveyard;
  if (zone === 'banished') return player.banished;
  if (zone === 'extraDeck') return player.extraDeck;
  if (zone === 'monsterZones') return player.monsterZones;
  if (zone === 'spellTrapZones') return player.spellTrapZones;
  if (zone === 'fieldZone') return [player.fieldZone];
  return null;
}

function getCardFromZone(
  player: PlayerState,
  zone: string,
  index: number | null
): { card: CardInstance | null; container: any[] | null; actualIndex: number } {
  const arr = getZoneArray(player, zone);
  if (!arr) return { card: null, container: null, actualIndex: -1 };

  if (zone === 'fieldZone') {
    const z = arr[0] as Zone;
    return { card: z.card, container: arr, actualIndex: 0 };
  }

  if (zone === 'monsterZones' || zone === 'spellTrapZones') {
    const z = arr[index ?? 0] as Zone;
    return { card: z.card, container: arr, actualIndex: index ?? 0 };
  }

  const idx = index ?? 0;
  return { card: arr[idx] as CardInstance, container: arr, actualIndex: idx };
}

function removeCardFromZone(player: PlayerState, zone: string, index: number | null): PlayerState {
  const newPlayer = { ...player };
  if (zone === 'hand') {
    newPlayer.hand = player.hand.filter((_, i) => i !== index);
  } else if (zone === 'tempHand') {
    newPlayer.tempHand = player.tempHand.filter((_, i) => i !== index);
  } else if (zone === 'deck') {
    newPlayer.deck = player.deck.filter((_, i) => i !== index);
  } else if (zone === 'graveyard') {
    newPlayer.graveyard = player.graveyard.filter((_, i) => i !== index);
  } else if (zone === 'banished') {
    newPlayer.banished = player.banished.filter((_, i) => i !== index);
  } else if (zone === 'extraDeck') {
    newPlayer.extraDeck = player.extraDeck.filter((_, i) => i !== index);
  } else if (zone === 'monsterZones') {
    const zones = [...player.monsterZones];
    zones[index ?? 0] = { ...zones[index ?? 0], card: null };
    newPlayer.monsterZones = zones;
  } else if (zone === 'spellTrapZones') {
    const zones = [...player.spellTrapZones];
    zones[index ?? 0] = { ...zones[index ?? 0], card: null };
    newPlayer.spellTrapZones = zones;
  } else if (zone === 'fieldZone') {
    newPlayer.fieldZone = { ...player.fieldZone, card: null };
  }
  return newPlayer;
}

function addCardToZone(player: PlayerState, zone: string, index: number | null, card: CardInstance): PlayerState {
  const newPlayer = { ...player };
  if (zone === 'hand') {
    newPlayer.hand = [...player.hand, card];
  } else if (zone === 'tempHand') {
    newPlayer.tempHand = [...player.tempHand, card];
  } else if (zone === 'deck') {
    newPlayer.deck = shuffle([...player.deck, card]);
  } else if (zone === 'graveyard') {
    newPlayer.graveyard = [...player.graveyard, card];
  } else if (zone === 'banished') {
    newPlayer.banished = [...player.banished, card];
  } else if (zone === 'extraDeck') {
    newPlayer.extraDeck = [...player.extraDeck, card];
  } else if (zone === 'monsterZones') {
    const zones = [...player.monsterZones];
    zones[index ?? 0] = { ...zones[index ?? 0], card };
    newPlayer.monsterZones = zones;
  } else if (zone === 'spellTrapZones') {
    const zones = [...player.spellTrapZones];
    zones[index ?? 0] = { ...zones[index ?? 0], card };
    newPlayer.spellTrapZones = zones;
  } else if (zone === 'fieldZone') {
    newPlayer.fieldZone = { ...player.fieldZone, card };
  }
  return newPlayer;
}

export const useGameStore = create<GameStore>((set, get) => ({
  player1: createPlayerState(1, 'Player 1'),
  player2: createPlayerState(2, 'Player 2'),
  activePlayer: 1,
  turnCount: 1,
  extraMonsterZones: createEmptyEMZs(),
  selectedCard: null,
  detailCard: null,
  contextMenu: null,
  pileViewer: null,

  initializeDecks: (p1Main, p1Extra, p2Main, p2Extra) => {
    set((state) => {
      const p1 = { ...state.player1, deck: shuffle(p1Main), extraDeck: p1Extra };
      const p2 = { ...state.player2, deck: shuffle(p2Main), extraDeck: p2Extra };
      return { player1: p1, player2: p2, extraMonsterZones: createEmptyEMZs() };
    });
    get().drawCards(1, 5);
    get().drawCards(2, 5);
  },

  drawCards: (playerId, count) => {
    set((state) => {
      const player = getPlayer(state, playerId);
      const drawn = player.deck.slice(0, count);
      const remaining = player.deck.slice(count);
      const newPlayer = { ...player, hand: [...player.hand, ...drawn], deck: remaining };
      return setPlayer(state, playerId, newPlayer);
    });
  },

  switchTurn: () => {
    set((state) => ({
      activePlayer: state.activePlayer === 1 ? 2 : 1,
      turnCount: state.activePlayer === 2 ? state.turnCount + 1 : state.turnCount,
    }));
  },

  moveCard: (fromPlayer, fromZone, fromIndex, toPlayer, toZone, toIndex) => {
    set((state) => {
      let cardToMove: CardInstance | null = null;

      if (fromZone === 'extraMonsterZone') {
        const emz = state.extraMonsterZones[fromIndex ?? 0];
        if (!emz?.card) return state;
        cardToMove = emz.card;
      } else {
        const source = getPlayer(state, fromPlayer);
        const { card } = getCardFromZone(source, fromZone, fromIndex);
        if (!card) return state;
        cardToMove = card;
      }

      if (!cardToMove) return state;

      if (fromZone === 'deck' || fromZone === 'extraDeck') {
        cardToMove = { ...cardToMove, isFaceUp: true };
      }

      let newState: Partial<GameStore> = {};

      if (fromZone === 'extraMonsterZone') {
        newState.extraMonsterZones = state.extraMonsterZones.map((emz, i) =>
          i === (fromIndex ?? 0) ? { ...emz, card: null, controllerPlayerId: null } : emz
        );
      } else {
        const source = getPlayer(state, fromPlayer);
        const newSource = removeCardFromZone(source, fromZone, fromIndex);
        newState = { ...newState, ...setPlayer(state, fromPlayer, newSource) };
      }

      if (toZone === 'extraMonsterZone') {
        const emzIndex = toIndex ?? 0;
        const currentEmz = (newState.extraMonsterZones ?? state.extraMonsterZones)[emzIndex];
        if (currentEmz?.card) return state;

        const newEmzs = (newState.extraMonsterZones ?? [...state.extraMonsterZones]).map((emz, i) =>
          i === emzIndex ? { ...emz, card: cardToMove, controllerPlayerId: fromPlayer } : emz
        );
        newState.extraMonsterZones = newEmzs;
      } else {
        const dest = getPlayer({ ...state, ...newState } as GameStore, toPlayer);
        const newDest = addCardToZone(dest, toZone, toIndex, cardToMove);
        newState = { ...newState, ...setPlayer({ ...state, ...newState } as GameStore, toPlayer, newDest) };
      }

      return newState;
    });
  },

  setCardFaceUp: (playerId, zone, index, faceUp) => {
    set((state) => {
      if (zone === 'extraMonsterZone') {
        const emzIndex = index ?? 0;
        const emz = state.extraMonsterZones[emzIndex];
        if (!emz?.card) return state;
        return {
          extraMonsterZones: state.extraMonsterZones.map((z, i) =>
            i === emzIndex ? { ...z, card: { ...z.card!, isFaceUp: faceUp } } : z
          ),
        };
      }

      const player = getPlayer(state, playerId);
      const { card, container, actualIndex } = getCardFromZone(player, zone, index);
      if (!card || !container) return state;

      const newCard = { ...card, isFaceUp: faceUp };

      if (zone === 'monsterZones' || zone === 'spellTrapZones') {
        const zones = [...player.monsterZones];
        if (zone === 'spellTrapZones') {
          const stZones = [...player.spellTrapZones];
          stZones[actualIndex] = { ...stZones[actualIndex], card: newCard };
          return setPlayer(state, playerId, { ...player, spellTrapZones: stZones });
        }
        zones[actualIndex] = { ...zones[actualIndex], card: newCard };
        return setPlayer(state, playerId, { ...player, monsterZones: zones });
      }

      if (zone === 'fieldZone') {
        return setPlayer(state, playerId, { ...player, fieldZone: { ...player.fieldZone, card: newCard } });
      }

      return state;
    });
  },

  setCardAttack: (playerId, zone, index, isAttack) => {
    set((state) => {
      if (zone === 'extraMonsterZone') {
        const emzIndex = index ?? 0;
        const emz = state.extraMonsterZones[emzIndex];
        if (!emz?.card) return state;
        return {
          extraMonsterZones: state.extraMonsterZones.map((z, i) =>
            i === emzIndex ? { ...z, card: { ...z.card!, isAttack } } : z
          ),
        };
      }

      const player = getPlayer(state, playerId);
      if (zone !== 'monsterZones') return state;

      const zones = [...player.monsterZones];
      const card = zones[index ?? 0].card;
      if (!card) return state;

      zones[index ?? 0] = { ...zones[index ?? 0], card: { ...card, isAttack } };
      return setPlayer(state, playerId, { ...player, monsterZones: zones });
    });
  },

  setSelectedCard: (selection) => set({ selectedCard: selection }),
  setDetailCard: (card) => set({ detailCard: card }),
  setContextMenu: (menu) => set({ contextMenu: menu }),
  openPileViewer: (playerId, zone) => set({ pileViewer: { playerId, zone } }),
  closePileViewer: () => set({ pileViewer: null }),

  moveToTempHand: (playerId: 1 | 2, zone: string, cardInstanceId: string) => {
    set((state) => {
      const player = getPlayer(state, playerId);
      const arr = getZoneArray(player, zone);
      if (!arr) return state;

      const cardIndex = arr.findIndex((item: any) => {
        if (zone === 'monsterZones' || zone === 'spellTrapZones' || zone === 'fieldZone') {
          return (item as Zone).card?.instanceId === cardInstanceId;
        }
        return (item as CardInstance).instanceId === cardInstanceId;
      });

      if (cardIndex === -1) return state;

      let card: CardInstance | null;
      if (zone === 'monsterZones' || zone === 'spellTrapZones') {
        card = (arr[cardIndex] as Zone).card;
      } else if (zone === 'fieldZone') {
        card = (arr[0] as Zone).card;
      } else {
        card = arr[cardIndex] as CardInstance;
      }

      if (!card) return state;

      let newPlayer = removeCardFromZone(player, zone, cardIndex);
      newPlayer.tempHand = [...newPlayer.tempHand, { ...card, isFaceUp: true }];

      return setPlayer(state, playerId, newPlayer);
    });
  },

  sendToGraveyard: (playerId, zone, index) => {
    set((state) => {
      if (zone === 'extraMonsterZone') {
        const emzIndex = index ?? 0;
        const emz = state.extraMonsterZones[emzIndex];
        if (!emz?.card) return state;
        const controller = emz.controllerPlayerId ?? playerId;
        const controllerPlayer = getPlayer(state, controller);
        const newController = { ...controllerPlayer, graveyard: [...controllerPlayer.graveyard, emz.card] };
        return {
          ...setPlayer(state, controller, newController),
          extraMonsterZones: state.extraMonsterZones.map((z, i) =>
            i === emzIndex ? { ...z, card: null, controllerPlayerId: null } : z
          ),
        };
      }

      const player = getPlayer(state, playerId);
      const { card } = getCardFromZone(player, zone, index);
      if (!card) return state;

      const newPlayer = removeCardFromZone(player, zone, index);
      newPlayer.graveyard = [...newPlayer.graveyard, card];
      return setPlayer(state, playerId, newPlayer);
    });
  },
}));
