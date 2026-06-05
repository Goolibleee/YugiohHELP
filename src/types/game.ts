export interface Card {
  id: number;
  name: string;
  type: string;
  race: string;
  attribute?: string;
  level?: number;
  atk?: number;
  def?: number;
  desc: string;
  imageUrl: string;
  smallImageUrl: string;
}

export interface CardInstance {
  instanceId: string;
  cardId: number;
  name: string;
  type: string;
  race: string;
  attribute?: string;
  level?: number;
  atk?: number;
  def?: number;
  desc: string;
  imageUrl: string;
  smallImageUrl: string;
  isFaceUp: boolean;
  isAttack: boolean;
  isToken?: boolean;
}

export type ZoneType = 'monster' | 'spellTrap' | 'field' | 'extra' | 'deck' | 'gy' | 'banished' | 'hand';

export interface Zone {
  id: string;
  type: ZoneType;
  card: CardInstance | null;
  underneath: CardInstance[];
  counters: number;
}

export interface ExtraMonsterZone {
  id: string;
  card: CardInstance | null;
  controllerPlayerId: 1 | 2 | null;
  underneath: CardInstance[];
}

export interface PlayerState {
  id: 1 | 2;
  name: string;
  lifePoints: number;
  hand: CardInstance[];
  tempHand: CardInstance[];
  deck: CardInstance[];
  graveyard: CardInstance[];
  banished: CardInstance[];
  extraDeck: CardInstance[];
  monsterZones: Zone[];
  spellTrapZones: Zone[];
  fieldZone: Zone;
}

export interface GameState {
  player1: PlayerState;
  player2: PlayerState;
  activePlayer: 1 | 2;
  turnCount: number;
  extraMonsterZones: ExtraMonsterZone[];
}

export type SubZoneType = 'atkUp' | 'defUp' | 'defDown' | 'faceUp' | 'faceDown';

export type Location = {
  playerId: 1 | 2;
  zoneType: ZoneType;
  zoneIndex?: number;
  subZone?: SubZoneType;
};
