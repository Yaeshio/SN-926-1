export type ChunkState = 'moving' | 'crushed' | 'stored' | 'shipping';

export interface Chunk {
  id: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  weight: number;
  state: ChunkState;
  color: string;
  progress: number;
}

export interface Mine {
  id: string;
  x: number;
  y: number;
  level: number;
  chunkInterval: number;
  lastChunkTime: number;
}

export interface Crusher {
  id: string;
  x: number;
  y: number;
  processing: boolean;
  processingChunkId: string | null;
  processProgress: number;
  processSpeed: number;
}

export interface StoragePit {
  id: string;
  x: number;
  y: number;
  capacity: number;
  stored: number;
  chunks: string[];
}

export interface ShippingBerth {
  id: string;
  x: number;
  y: number;
  processing: boolean;
  processingChunkId: string | null;
  shipProgress: number;
  shipSpeed: number;
}

export interface GameState {
  funds: number;
  totalShipped: number;
  chunks: Chunk[];
  mines: Mine[];
  crushers: Crusher[];
  storagePit: StoragePit;
  shippingBerths: ShippingBerth[];
  running: boolean;
  tick: number;
  log: string[];
}
