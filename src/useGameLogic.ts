import { useCallback, useEffect, useRef, useState } from 'react';
import { Chunk, GameState, Mine, Crusher, StoragePit, ShippingBerth } from './types';

const CANVAS_WIDTH = 900;
const MINE_X = 80;
const CRUSHER_X = 220;
const PIT_X = 400;
const BERTH_X = 620;

const MINE_Y_BASE = 150;
const CRUSHER_Y = 280;
const PIT_Y = 280;
const BERTH_Y_BASE = 180;

const CHUNK_SPEED = 2.5;
const CRUSH_TIME = 90;
const SHIP_TIME = 120;
const CHUNK_VALUE_PER_TON = 800;

function randomColor(): string {
  const colors = ['#b45309', '#92400e', '#78350f', '#a16207', '#854d0e', '#713f12'];
  return colors[Math.floor(Math.random() * colors.length)];
}

function generateId(): string {
  return Math.random().toString(36).slice(2, 9);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export const LAYOUT = {
  CANVAS_WIDTH,
  MINE_X,
  CRUSHER_X,
  PIT_X,
  BERTH_X,
  MINE_Y_BASE,
  CRUSHER_Y,
  PIT_Y,
  BERTH_Y_BASE,
};

const initialMines: Mine[] = [
  { id: 'mine-1', x: MINE_X, y: MINE_Y_BASE, level: 1, chunkInterval: 180, lastChunkTime: 0 },
];

const initialCrushers: Crusher[] = [
  { id: 'crusher-1', x: CRUSHER_X, y: CRUSHER_Y, processing: false, processingChunkId: null, processProgress: 0, processSpeed: 1 },
];

const initialStoragePit: StoragePit = {
  id: 'pit-1', x: PIT_X, y: PIT_Y, capacity: 20, stored: 0, chunks: [],
};

const initialBerths: ShippingBerth[] = [
  { id: 'berth-1', x: BERTH_X, y: BERTH_Y_BASE, processing: false, processingChunkId: null, shipProgress: 0, shipSpeed: 1 },
  { id: 'berth-2', x: BERTH_X, y: BERTH_Y_BASE + 140, processing: false, processingChunkId: null, shipProgress: 0, shipSpeed: 1 },
];

function createInitialState(): GameState {
  return {
    funds: 50000,
    totalShipped: 0,
    chunks: [],
    mines: initialMines,
    crushers: initialCrushers,
    storagePit: initialStoragePit,
    shippingBerths: initialBerths,
    running: false,
    tick: 0,
    log: ['シミュレータ起動待機中...'],
  };
}

export function useGameLogic() {
  const [state, setState] = useState<GameState>(createInitialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  const animFrameRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);

  const addLog = useCallback((msg: string) => {
    setState(prev => ({
      ...prev,
      log: [msg, ...prev.log].slice(0, 50),
    }));
  }, []);

  const tick = useCallback(() => {
    setState(prev => {
      if (!prev.running) return prev;

      let chunks = [...prev.chunks];
      let mines = [...prev.mines];
      let crushers = [...prev.crushers];
      let pit = { ...prev.storagePit, chunks: [...prev.storagePit.chunks] };
      let berths = prev.shippingBerths.map(b => ({ ...b }));
      let funds = prev.funds;
      let totalShipped = prev.totalShipped;
      const newTick = prev.tick + 1;
      const newLogs: string[] = [];

      // Step 1: Mine generates chunks
      mines = mines.map(mine => {
        if (newTick - mine.lastChunkTime >= mine.chunkInterval) {
          const weight = parseFloat((Math.random() * 8 + 2).toFixed(1));
          const newChunk: Chunk = {
            id: generateId(),
            x: mine.x,
            y: mine.y + Math.random() * 60 - 30,
            targetX: CRUSHER_X,
            targetY: CRUSHER_Y,
            weight,
            state: 'moving',
            color: randomColor(),
            progress: 0,
          };
          chunks.push(newChunk);
          newLogs.push(`切羽: チャンク生成 (${weight}t)`);
          return { ...mine, lastChunkTime: newTick };
        }
        return mine;
      });

      // Step 2: Move chunks toward target
      chunks = chunks.map(chunk => {
        if (chunk.state !== 'moving') return chunk;
        const dx = chunk.targetX - chunk.x;
        const dy = chunk.targetY - chunk.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < CHUNK_SPEED + 2) {
          return { ...chunk, x: chunk.targetX, y: chunk.targetY };
        }
        return {
          ...chunk,
          x: chunk.x + (dx / dist) * CHUNK_SPEED,
          y: chunk.y + (dy / dist) * CHUNK_SPEED,
        };
      });

      // Step 3: Crushing
      crushers = crushers.map(crusher => {
        // Check if a moving chunk has arrived at this crusher
        const arriving = chunks.find(
          c => c.state === 'moving' &&
            Math.abs(c.x - crusher.x) < 4 &&
            Math.abs(c.y - crusher.y) < 4 &&
            crusher.processingChunkId === null
        );
        if (arriving && !crusher.processing) {
          chunks = chunks.map(c =>
            c.id === arriving.id ? { ...c, state: 'crushed' as const } : c
          );
          newLogs.push(`破砕機: 処理開始 (${arriving.weight}t)`);
          return { ...crusher, processing: true, processingChunkId: arriving.id, processProgress: 0 };
        }
        if (crusher.processing && crusher.processingChunkId) {
          const newProgress = crusher.processProgress + crusher.processSpeed;
          if (newProgress >= CRUSH_TIME) {
            // Move chunk to pit
            const chunk = chunks.find(c => c.id === crusher.processingChunkId);
            if (chunk && pit.stored < pit.capacity) {
              chunks = chunks.map(c =>
                c.id === crusher.processingChunkId
                  ? { ...c, state: 'moving' as const, x: crusher.x, y: crusher.y, targetX: PIT_X, targetY: PIT_Y + (pit.stored % 5) * 20 - 40 }
                  : c
              );
              newLogs.push(`破砕完了: ピットへ移送`);
            }
            return { ...crusher, processing: false, processingChunkId: null, processProgress: 0 };
          }
          return { ...crusher, processProgress: newProgress };
        }
        return crusher;
      });

      // Step 4: Chunks arrive at pit
      const arrivedAtPit = chunks.filter(
        c => c.state === 'moving' &&
          Math.abs(c.x - PIT_X) < 4 &&
          Math.abs(c.y - c.targetY) < 4 &&
          c.targetX === PIT_X
      );
      arrivedAtPit.forEach(chunk => {
        if (pit.stored < pit.capacity) {
          chunks = chunks.map(c =>
            c.id === chunk.id ? { ...c, state: 'stored' as const, x: PIT_X + (pit.chunks.length % 4) * 18 - 27, y: PIT_Y + Math.floor(pit.chunks.length / 4) * 18 - 27 } : c
          );
          pit.chunks.push(chunk.id);
          pit.stored++;
          newLogs.push(`ピット: 格納 (残 ${pit.stored}/${pit.capacity})`);
        }
      });

      // Step 5: Shipping berths pick from pit
      berths = berths.map(berth => {
        if (!berth.processing && pit.chunks.length > 0) {
          const chunkId = pit.chunks[0];
          pit.chunks = pit.chunks.slice(1);
          pit.stored = Math.max(0, pit.stored - 1);
          chunks = chunks.map(c =>
            c.id === chunkId
              ? { ...c, state: 'moving' as const, targetX: berth.x, targetY: berth.y }
              : c
          );
          newLogs.push(`バース ${berth.id}: 出荷開始`);
          return { ...berth, processing: true, processingChunkId: chunkId, shipProgress: 0 };
        }
        if (berth.processing && berth.processingChunkId) {
          // Check if chunk arrived
          const chunk = chunks.find(c => c.id === berth.processingChunkId);
          if (chunk && Math.abs(chunk.x - berth.x) < 4 && Math.abs(chunk.y - berth.y) < 4) {
            // Mark as shipping
            chunks = chunks.map(c =>
              c.id === berth.processingChunkId ? { ...c, state: 'shipping' as const } : c
            );
          }
          const arrivedChunk = chunks.find(c => c.id === berth.processingChunkId && c.state === 'shipping');
          if (arrivedChunk) {
            const newProgress = berth.shipProgress + berth.shipSpeed;
            if (newProgress >= SHIP_TIME) {
              const value = Math.round(arrivedChunk.weight * CHUNK_VALUE_PER_TON);
              funds += value;
              totalShipped += arrivedChunk.weight;
              chunks = chunks.filter(c => c.id !== berth.processingChunkId);
              newLogs.push(`出荷完了: ${arrivedChunk.weight}t → +¥${value.toLocaleString()}`);
              return { ...berth, processing: false, processingChunkId: null, shipProgress: 0 };
            }
            return { ...berth, shipProgress: newProgress };
          }
        }
        return berth;
      });

      const newState: GameState = {
        ...prev,
        chunks,
        mines,
        crushers,
        storagePit: pit,
        shippingBerths: berths,
        funds,
        totalShipped,
        tick: newTick,
        log: newLogs.length > 0 ? [...newLogs.reverse(), ...prev.log].slice(0, 50) : prev.log,
      };
      return newState;
    });
  }, []);

  const animate = useCallback((timestamp: number) => {
    if (timestamp - lastTickRef.current >= 50) {
      lastTickRef.current = timestamp;
      tick();
    }
    animFrameRef.current = requestAnimationFrame(animate);
  }, [tick]);

  useEffect(() => {
    animFrameRef.current = requestAnimationFrame(animate);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [animate]);

  const toggleRunning = useCallback(() => {
    setState(prev => ({
      ...prev,
      running: !prev.running,
      log: prev.running
        ? ['一時停止中...', ...prev.log]
        : ['シミュレーション開始!', ...prev.log],
    }));
  }, []);

  const reset = useCallback(() => {
    setState(createInitialState());
  }, []);

  const upgradeMine = useCallback(() => {
    setState(prev => {
      const mine = prev.mines[0];
      const cost = mine.level * 20000;
      if (prev.funds < cost) return prev;
      return {
        ...prev,
        funds: prev.funds - cost,
        mines: prev.mines.map((m, i) =>
          i === 0
            ? { ...m, level: m.level + 1, chunkInterval: Math.max(60, m.chunkInterval - 20) }
            : m
        ),
        log: [`切羽アップグレード! Lv${mine.level + 1} (生産速度UP)`, ...prev.log].slice(0, 50),
      };
    });
  }, []);

  const upgradeCrusher = useCallback(() => {
    setState(prev => {
      const cost = 30000;
      if (prev.funds < cost) return prev;
      return {
        ...prev,
        funds: prev.funds - cost,
        crushers: prev.crushers.map((c, i) =>
          i === 0 ? { ...c, processSpeed: parseFloat((c.processSpeed + 0.5).toFixed(1)) } : c
        ),
        log: [`破砕機アップグレード! 処理速度UP`, ...prev.log].slice(0, 50),
      };
    });
  }, []);

  const expandPit = useCallback(() => {
    setState(prev => {
      const cost = 15000;
      if (prev.funds < cost) return prev;
      return {
        ...prev,
        funds: prev.funds - cost,
        storagePit: { ...prev.storagePit, capacity: prev.storagePit.capacity + 10 },
        log: [`貯蔵ピット拡張! 容量+10`, ...prev.log].slice(0, 50),
      };
    });
  }, []);

  return { state, toggleRunning, reset, upgradeMine, upgradeCrusher, expandPit };
}

export { lerp, CHUNK_VALUE_PER_TON };
