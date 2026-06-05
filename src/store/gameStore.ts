import { create } from 'zustand';
import type { Card, CardInstance, PlayerState, Zone, ExtraMonsterZone } from '../types/game';
import { shuffle } from '../utils/shuffle';
import { skyStrikerDeck, skyStrikerExtra, junkSynchronDeck, junkSynchronExtra } from '../data/decklists';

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
    underneath: [],
    counters: 0,
  }));
}

function createEmptyEMZs(): ExtraMonsterZone[] {
  return [
    { id: 'emz-0', card: null, controllerPlayerId: null, underneath: [] },
    { id: 'emz-1', card: null, controllerPlayerId: null, underneath: [] },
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
    fieldZone: { id: 'field', type: 'field', card: null, underneath: [], counters: 0 },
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
  pileViewer: { playerId: 1 | 2; zone: string; index?: number } | null;
  diceRoll: number | null;

  screen: 'start' | 'game' | 'deckEditor';
  deckEditingPlayer: 1 | 2;
  p1MainDeckNames: string[];
  p1ExtraDeckNames: string[];
  p2MainDeckNames: string[];
  p2ExtraDeckNames: string[];

  initializeDecks: (p1Main: CardInstance[], p1Extra: CardInstance[], p2Main: CardInstance[], p2Extra: CardInstance[]) => void;
  drawCards: (playerId: 1 | 2, count: number) => void;
  switchTurn: () => void;
  moveCard: (
    fromPlayer: 1 | 2,
    fromZone: string,
    fromIndex: number | null,
    toPlayer: 1 | 2,
    toZone: string,
    toIndex: number | null,
    toSubZone?: string
  ) => void;
  setCardFaceUp: (playerId: 1 | 2, zone: string, index: number | null, faceUp: boolean) => void;
  setCardAttack: (playerId: 1 | 2, zone: string, index: number | null, isAttack: boolean) => void;
  setSelectedCard: (selection: { playerId: 1 | 2; location: string; card: CardInstance } | null) => void;
  setDetailCard: (card: CardInstance | null) => void;
  setContextMenu: (menu: { x: number; y: number; card: CardInstance; playerId: 1 | 2; location: string; index: number | null } | null) => void;
  openPileViewer: (playerId: 1 | 2, zone: string, index?: number) => void;
  closePileViewer: () => void;
  moveToTempHand: (playerId: 1 | 2, zone: string, cardInstanceId: string) => void;
  sendToGraveyard: (playerId: 1 | 2, zone: string, index: number | null) => void;

  spawnToken: (playerId: 1 | 2, zone: string, index: number | null, subZone: string | undefined, token: Card) => void;
  incrementCounter: (playerId: 1 | 2, zone: string, index: number | null) => void;
  decrementCounter: (playerId: 1 | 2, zone: string, index: number | null) => void;
  rollDice: () => void;

  setScreen: (screen: 'start' | 'game' | 'deckEditor') => void;
  setDeckEditingPlayer: (player: 1 | 2) => void;
  addCardToDeck: (playerId: 1 | 2, name: string, isExtra: boolean) => void;
  removeCardFromDeck: (playerId: 1 | 2, name: string, isExtra: boolean) => void;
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
    const current = zones[index ?? 0];
    if (current.underneath.length > 0) {
      const newUnderneath = [...current.underneath];
      const newTop = newUnderneath.pop()!;
      zones[index ?? 0] = { ...current, card: newTop, underneath: newUnderneath, counters: current.counters };
    } else {
      zones[index ?? 0] = { ...current, card: null, underneath: [], counters: 0 };
    }
    newPlayer.monsterZones = zones;
  } else if (zone === 'spellTrapZones') {
    const zones = [...player.spellTrapZones];
    zones[index ?? 0] = { ...zones[index ?? 0], card: null, counters: 0 };
    newPlayer.spellTrapZones = zones;
  } else if (zone === 'fieldZone') {
    newPlayer.fieldZone = { ...player.fieldZone, card: null, counters: 0 };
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
    const current = zones[index ?? 0];
    if (current.card) {
      zones[index ?? 0] = { ...current, card, underneath: [...current.underneath, current.card] };
    } else {
      zones[index ?? 0] = { ...current, card, underneath: [] };
    }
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
  diceRoll: null,
  screen: 'start',
  deckEditingPlayer: 1,
  p1MainDeckNames: [...skyStrikerDeck],
  p1ExtraDeckNames: [...skyStrikerExtra],
  p2MainDeckNames: [...junkSynchronDeck],
  p2ExtraDeckNames: [...junkSynchronExtra],

  initializeDecks: (p1Main, p1Extra, p2Main, p2Extra) => {
    set(() => {
      const p1 = createPlayerState(1, 'Player 1');
      const p2 = createPlayerState(2, 'Player 2');
      p1.deck = shuffle(p1Main);
      p1.extraDeck = p1Extra;
      p2.deck = shuffle(p2Main);
      p2.extraDeck = p2Extra;
      return {
        player1: p1,
        player2: p2,
        extraMonsterZones: createEmptyEMZs(),
        selectedCard: null,
        detailCard: null,
        contextMenu: null,
        pileViewer: null,
        diceRoll: null,
        activePlayer: 1,
        turnCount: 1,
      };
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

  moveCard: (fromPlayer, fromZone, fromIndex, toPlayer, toZone, toIndex, toSubZone) => {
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

      // Reset to face-up upright when leaving monster/spell zones
      if (fromZone === 'monsterZones' || fromZone === 'spellTrapZones') {
        cardToMove = { ...cardToMove, isFaceUp: true, isAttack: true };
      }

      // Apply sub-zone orientation when entering monster/spell zones
      if (toZone === 'monsterZones') {
        if (toSubZone === 'atkUp') {
          cardToMove = { ...cardToMove, isFaceUp: true, isAttack: true };
        } else if (toSubZone === 'defUp') {
          cardToMove = { ...cardToMove, isFaceUp: true, isAttack: false };
        } else if (toSubZone === 'defDown') {
          cardToMove = { ...cardToMove, isFaceUp: false, isAttack: false };
        } else {
          cardToMove = { ...cardToMove, isFaceUp: true, isAttack: true };
        }
      } else if (toZone === 'spellTrapZones') {
        if (toSubZone === 'faceUp') {
          cardToMove = { ...cardToMove, isFaceUp: true, isAttack: true };
        } else if (toSubZone === 'faceDown') {
          cardToMove = { ...cardToMove, isFaceUp: false, isAttack: true };
        } else {
          cardToMove = { ...cardToMove, isFaceUp: true, isAttack: true };
        }
      }

      let newState: Partial<GameStore> = {};

      if (fromZone === 'extraMonsterZone') {
        newState.extraMonsterZones = state.extraMonsterZones.map((emz, i) => {
          if (i !== (fromIndex ?? 0)) return emz;
          if (emz.underneath.length > 0) {
            const newUnderneath = [...emz.underneath];
            const newTop = newUnderneath.pop()!;
            return { ...emz, card: newTop, underneath: newUnderneath };
          }
          return { ...emz, card: null, controllerPlayerId: null, underneath: [] };
        });
      } else {
        const source = getPlayer(state, fromPlayer);
        const newSource = removeCardFromZone(source, fromZone, fromIndex);
        newState = { ...newState, ...setPlayer(state, fromPlayer, newSource) };
      }

      if (toZone === 'extraMonsterZone') {
        const emzIndex = toIndex ?? 0;

        const newEmzs = (newState.extraMonsterZones ?? [...state.extraMonsterZones]).map((emz, i) => {
          if (i !== emzIndex) return emz;
          if (emz.card) {
            return { ...emz, card: cardToMove, underneath: [...emz.underneath, emz.card] };
          }
          return { ...emz, card: cardToMove, controllerPlayerId: fromPlayer, underneath: [] };
        });
        newState.extraMonsterZones = newEmzs;
      } else {
        // Block spell/trap zones if already occupied
        if (toZone === 'spellTrapZones') {
          const dest = getPlayer({ ...state, ...newState } as GameStore, toPlayer);
          if (dest.spellTrapZones[toIndex ?? 0]?.card) return state;
        }

        // Destroy tokens moving to non-field zones
        const isToken = cardToMove.isToken;
        const isNonFieldZone = toZone === 'hand' || toZone === 'deck' || toZone === 'graveyard' || toZone === 'banished' || toZone === 'tempHand' || toZone === 'extraDeck';
        if (isToken && isNonFieldZone) {
          // Token is destroyed — don't add to destination
        } else {
          const dest = getPlayer({ ...state, ...newState } as GameStore, toPlayer);
          const newDest = addCardToZone(dest, toZone, toIndex, cardToMove);
          newState = { ...newState, ...setPlayer({ ...state, ...newState } as GameStore, toPlayer, newDest) };
        }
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
  openPileViewer: (playerId, zone, index) => set({ pileViewer: { playerId, zone, index } }),
  closePileViewer: () => set({ pileViewer: null }),

  moveToTempHand: (playerId: 1 | 2, zone: string, cardInstanceId: string) => {
    set((state) => {
      const player = getPlayer(state, playerId);

      // Handle extra monster zone separately
      if (zone === 'extraMonsterZone') {
        for (let i = 0; i < state.extraMonsterZones.length; i++) {
          const emz = state.extraMonsterZones[i];
          // Check top card
          if (emz.card?.instanceId === cardInstanceId) {
            const newPlayer = { ...player, tempHand: [...player.tempHand, { ...emz.card, isFaceUp: true }] };
            const newEmzs = state.extraMonsterZones.map((z, idx) => {
              if (idx !== i) return z;
              if (z.underneath.length > 0) {
                const newUnderneath = [...z.underneath];
                const newTop = newUnderneath.pop()!;
                return { ...z, card: newTop, underneath: newUnderneath };
              }
              return { ...z, card: null, controllerPlayerId: null, underneath: [] };
            });
            return { ...setPlayer(state, playerId, newPlayer), extraMonsterZones: newEmzs };
          }
          // Check underneath
          const uIdx = emz.underneath.findIndex((c) => c.instanceId === cardInstanceId);
          if (uIdx !== -1) {
            const card = emz.underneath[uIdx];
            const newEmz = { ...emz, underneath: emz.underneath.filter((c) => c.instanceId !== cardInstanceId) };
            const newPlayer = { ...player, tempHand: [...player.tempHand, { ...card, isFaceUp: true }] };
            return {
              ...setPlayer(state, playerId, newPlayer),
              extraMonsterZones: state.extraMonsterZones.map((z, idx) => idx === i ? newEmz : z),
            };
          }
        }
        return state;
      }

      const arr = getZoneArray(player, zone);
      if (!arr) return state;

      // Check top card first
      let cardIndex = arr.findIndex((item: any) => {
        if (zone === 'monsterZones' || zone === 'spellTrapZones' || zone === 'fieldZone') {
          return (item as Zone).card?.instanceId === cardInstanceId;
        }
        return (item as CardInstance).instanceId === cardInstanceId;
      });

      let card: CardInstance | null = null;
      let isUnderneath = false;

      if (cardIndex !== -1) {
        if (zone === 'monsterZones' || zone === 'spellTrapZones') {
          card = (arr[cardIndex] as Zone).card;
        } else if (zone === 'fieldZone') {
          card = (arr[0] as Zone).card;
        } else {
          card = arr[cardIndex] as CardInstance;
        }
      }

      // Also search underneath for monster zones
      if (cardIndex === -1 && zone === 'monsterZones') {
        for (let i = 0; i < arr.length; i++) {
          const z = arr[i] as Zone;
          const uIdx = z.underneath.findIndex((c) => c.instanceId === cardInstanceId);
          if (uIdx !== -1) {
            cardIndex = i;
            card = z.underneath[uIdx];
            isUnderneath = true;
            break;
          }
        }
      }

      if (!card || cardIndex === -1) return state;

      let newPlayer: PlayerState;
      if (isUnderneath && zone === 'monsterZones') {
        const zones = [...player.monsterZones];
        const z = zones[cardIndex];
        zones[cardIndex] = { ...z, underneath: z.underneath.filter((c) => c.instanceId !== cardInstanceId) };
        newPlayer = { ...player, monsterZones: zones };
      } else {
        newPlayer = removeCardFromZone(player, zone, cardIndex);
      }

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
          extraMonsterZones: state.extraMonsterZones.map((z, i) => {
            if (i !== emzIndex) return z;
            if (z.underneath.length > 0) {
              const newUnderneath = [...z.underneath];
              const newTop = newUnderneath.pop()!;
              return { ...z, card: newTop, underneath: newUnderneath };
            }
            return { ...z, card: null, controllerPlayerId: null, underneath: [] };
          }),
        };
      }

      const player = getPlayer(state, playerId);
      const { card } = getCardFromZone(player, zone, index);
      if (!card) return state;

      const newPlayer = removeCardFromZone(player, zone, index);
      // Destroy token instead of sending to GY
      if (!card.isToken) {
        newPlayer.graveyard = [...newPlayer.graveyard, card];
      }
      return setPlayer(state, playerId, newPlayer);
    });
  },

  spawnToken: (playerId, zone, index, subZone, token) => {
    set((state) => {
      const instance: CardInstance = {
        ...token,
        cardId: token.id,
        instanceId: `token-${++instanceCounter}-${Date.now()}`,
        isFaceUp: true,
        isAttack: true,
        isToken: true,
      };

      let newState: Partial<GameStore> = {};

      if (zone === 'monsterZones') {
        if (subZone === 'defUp') {
          instance.isFaceUp = true;
          instance.isAttack = false;
        } else if (subZone === 'defDown') {
          instance.isFaceUp = false;
          instance.isAttack = false;
        }
        const dest = getPlayer(state, playerId);
        const newDest = addCardToZone(dest, zone, index, instance);
        newState = { ...newState, ...setPlayer(state, playerId, newDest) };
      } else if (zone === 'spellTrapZones') {
        if (subZone === 'faceDown') {
          instance.isFaceUp = false;
        }
        const dest = getPlayer(state, playerId);
        const newDest = addCardToZone(dest, zone, index, instance);
        newState = { ...newState, ...setPlayer(state, playerId, newDest) };
      } else {
        const dest = getPlayer(state, playerId);
        const newDest = addCardToZone(dest, zone, index, instance);
        newState = { ...newState, ...setPlayer(state, playerId, newDest) };
      }

      return newState;
    });
  },

  incrementCounter: (playerId, zone, index) => {
    set((state) => {
      const player = getPlayer(state, playerId);
      if (zone === 'monsterZones') {
        const zones = [...player.monsterZones];
        zones[index ?? 0] = { ...zones[index ?? 0], counters: zones[index ?? 0].counters + 1 };
        return setPlayer(state, playerId, { ...player, monsterZones: zones });
      }
      if (zone === 'spellTrapZones') {
        const zones = [...player.spellTrapZones];
        zones[index ?? 0] = { ...zones[index ?? 0], counters: zones[index ?? 0].counters + 1 };
        return setPlayer(state, playerId, { ...player, spellTrapZones: zones });
      }
      if (zone === 'fieldZone') {
        return setPlayer(state, playerId, { ...player, fieldZone: { ...player.fieldZone, counters: player.fieldZone.counters + 1 } });
      }
      return state;
    });
  },

  decrementCounter: (playerId, zone, index) => {
    set((state) => {
      const player = getPlayer(state, playerId);
      if (zone === 'monsterZones') {
        const zones = [...player.monsterZones];
        const newCount = Math.max(0, zones[index ?? 0].counters - 1);
        zones[index ?? 0] = { ...zones[index ?? 0], counters: newCount };
        return setPlayer(state, playerId, { ...player, monsterZones: zones });
      }
      if (zone === 'spellTrapZones') {
        const zones = [...player.spellTrapZones];
        const newCount = Math.max(0, zones[index ?? 0].counters - 1);
        zones[index ?? 0] = { ...zones[index ?? 0], counters: newCount };
        return setPlayer(state, playerId, { ...player, spellTrapZones: zones });
      }
      if (zone === 'fieldZone') {
        const newCount = Math.max(0, player.fieldZone.counters - 1);
        return setPlayer(state, playerId, { ...player, fieldZone: { ...player.fieldZone, counters: newCount } });
      }
      return state;
    });
  },

  rollDice: () => {
    set({ diceRoll: Math.floor(Math.random() * 6) + 1 });
  },

  setScreen: (screen) => set({ screen }),
  setDeckEditingPlayer: (deckEditingPlayer) => set({ deckEditingPlayer }),

  addCardToDeck: (playerId, name, isExtra) => {
    set((state) => {
      if (playerId === 1) {
        return isExtra
          ? { p1ExtraDeckNames: [...state.p1ExtraDeckNames, name] }
          : { p1MainDeckNames: [...state.p1MainDeckNames, name] };
      }
      return isExtra
        ? { p2ExtraDeckNames: [...state.p2ExtraDeckNames, name] }
        : { p2MainDeckNames: [...state.p2MainDeckNames, name] };
    });
  },

  removeCardFromDeck: (playerId, name, isExtra) => {
    set((state) => {
      const removeOne = (arr: string[]) => {
        const idx = arr.indexOf(name);
        if (idx === -1) return arr;
        const copy = [...arr];
        copy.splice(idx, 1);
        return copy;
      };
      if (playerId === 1) {
        return isExtra
          ? { p1ExtraDeckNames: removeOne(state.p1ExtraDeckNames) }
          : { p1MainDeckNames: removeOne(state.p1MainDeckNames) };
      }
      return isExtra
        ? { p2ExtraDeckNames: removeOne(state.p2ExtraDeckNames) }
        : { p2MainDeckNames: removeOne(state.p2MainDeckNames) };
    });
  },
}));
