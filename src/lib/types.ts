export interface GameConfig {
  mode: 'solo' | 'multiplayer';
  playerName: string;
  roomCode?: string;
  playerId?: string;
  isHost?: boolean;
  initialPlayers?: PlayerData[];
  myPlayer?: PlayerData;
}

export interface PlayerData {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  z: number;
  rotY: number;
  pitch?: number;
  kills: number;
  score: number;
  ammo: number;
  alive: boolean;
  isHost: boolean;
  color: number;
  isMoving?: boolean;
  walkPhase?: number;
}

export interface BulletData {
  id: string;
  ox: number; oy: number; oz: number;
  dx: number; dy: number; dz: number;
  shooterId: string;
  isEnemy?: boolean;
}

export interface EnemyData {
  id: string;
  hp: number;
  maxHp: number;
  x: number; y: number; z: number;
  rotY: number;
  alive: boolean;
}

export interface Collider {
  type: 'circle' | 'box';
  x: number; z: number;
  r?: number;
  w?: number; d?: number;
}
