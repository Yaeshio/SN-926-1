import React, { useRef, useEffect } from 'react';
import { GameState } from './types';
import { LAYOUT } from './useGameLogic';

const CANVAS_H = 560;
const MINE_W = 70;
const CRUSHER_W = 60;
const PIT_W = 80;
const BERTH_W = 75;
const CHUNK_R = 10;

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

interface Props {
  state: GameState;
}

export default function MineSimulator({ state }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    // Background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, W, H);

    // Grid lines subtle
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx < W; gx += 40) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
    }
    for (let gy = 0; gy < H; gy += 40) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
    }

    // Flow arrows
    const arrowColor = 'rgba(148,163,184,0.25)';
    const arrowPoints = [
      [LAYOUT.MINE_X + MINE_W / 2 + 10, CANVAS_H / 2],
      [LAYOUT.CRUSHER_X - CRUSHER_W / 2 - 10, CANVAS_H / 2],
      [LAYOUT.CRUSHER_X + CRUSHER_W / 2 + 10, CANVAS_H / 2],
      [LAYOUT.PIT_X - PIT_W / 2 - 10, CANVAS_H / 2],
      [LAYOUT.PIT_X + PIT_W / 2 + 10, CANVAS_H / 2],
      [LAYOUT.BERTH_X - BERTH_W / 2 - 10, CANVAS_H / 2],
    ];
    ctx.strokeStyle = arrowColor;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    for (let i = 0; i < arrowPoints.length; i += 2) {
      ctx.beginPath();
      ctx.moveTo(arrowPoints[i][0], arrowPoints[i][1]);
      ctx.lineTo(arrowPoints[i + 1][0], arrowPoints[i + 1][1]);
      ctx.stroke();
      // Arrowhead
      const ax = arrowPoints[i + 1][0];
      const ay = arrowPoints[i + 1][1];
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - 8, ay - 5);
      ctx.lineTo(ax - 8, ay + 5);
      ctx.closePath();
      ctx.fillStyle = arrowColor;
      ctx.fill();
    }
    ctx.setLineDash([]);

    // === MINE ===
    state.mines.forEach(mine => {
      const mx = mine.x - MINE_W / 2;
      const my = mine.y - 60;
      // Glow
      const grad = ctx.createRadialGradient(mine.x, mine.y, 5, mine.x, mine.y, 80);
      grad.addColorStop(0, 'rgba(234,179,8,0.15)');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(mx - 30, my - 30, MINE_W + 60, 180);

      drawRoundRect(ctx, mx, my, MINE_W, 120, 10);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Mountain icon
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.moveTo(mine.x - 20, mine.y + 20);
      ctx.lineTo(mine.x, mine.y - 20);
      ctx.lineTo(mine.x + 20, mine.y + 20);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a16207';
      ctx.beginPath();
      ctx.moveTo(mine.x - 10, mine.y + 20);
      ctx.lineTo(mine.x + 5, mine.y - 5);
      ctx.lineTo(mine.x + 20, mine.y + 20);
      ctx.closePath();
      ctx.fill();
      // Snow cap
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.moveTo(mine.x - 5, mine.y - 10);
      ctx.lineTo(mine.x, mine.y - 20);
      ctx.lineTo(mine.x + 5, mine.y - 10);
      ctx.closePath();
      ctx.fill();

      // Label
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('切羽', mine.x, my + 108);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px sans-serif';
      ctx.fillText(`Lv ${mine.level}`, mine.x, my - 8);
    });

    // === CRUSHER ===
    state.crushers.forEach(crusher => {
      const cx = crusher.x - CRUSHER_W / 2;
      const cy = crusher.y - 55;

      // Glow when active
      if (crusher.processing) {
        const g = ctx.createRadialGradient(crusher.x, crusher.y, 5, crusher.x, crusher.y, 60);
        g.addColorStop(0, 'rgba(239,68,68,0.2)');
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.fillRect(cx - 20, cy - 20, CRUSHER_W + 40, 150);
      }

      drawRoundRect(ctx, cx, cy, CRUSHER_W, 110, 10);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = crusher.processing ? '#ef4444' : '#475569';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Gear icon
      ctx.fillStyle = crusher.processing ? '#ef4444' : '#64748b';
      ctx.font = '28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚙', crusher.x, crusher.y + 10);

      // Progress bar
      if (crusher.processing) {
        const pct = crusher.processProgress / 90;
        ctx.fillStyle = '#1e293b';
        drawRoundRect(ctx, cx + 5, cy + 72, CRUSHER_W - 10, 10, 5);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        drawRoundRect(ctx, cx + 5, cy + 72, (CRUSHER_W - 10) * pct, 10, 5);
        ctx.fill();
      }

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('破砕機', crusher.x, cy + 98);
    });

    // === STORAGE PIT ===
    {
      const pit = state.storagePit;
      const px = pit.x - PIT_W / 2;
      const py = pit.y - 65;

      const fillPct = pit.stored / pit.capacity;
      if (fillPct > 0.7) {
        const g = ctx.createRadialGradient(pit.x, pit.y, 5, pit.x, pit.y, 70);
        g.addColorStop(0, 'rgba(234,179,8,0.2)');
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.fillRect(px - 20, py - 20, PIT_W + 40, 170);
      }

      drawRoundRect(ctx, px, py, PIT_W, 130, 10);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = fillPct > 0.8 ? '#f59e0b' : '#475569';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Fill visualization
      const fillH = 60 * fillPct;
      ctx.fillStyle = `rgba(180,83,9,${0.3 + fillPct * 0.5})`;
      drawRoundRect(ctx, px + 5, py + 55 - fillH + 5, PIT_W - 10, fillH, 5);
      ctx.fill();

      // Capacity bar
      ctx.fillStyle = '#0f172a';
      drawRoundRect(ctx, px + 5, py + 65, PIT_W - 10, 12, 6);
      ctx.fill();
      ctx.fillStyle = fillPct > 0.8 ? '#f59e0b' : '#22c55e';
      drawRoundRect(ctx, px + 5, py + 65, (PIT_W - 10) * fillPct, 12, 6);
      ctx.fill();

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('貯蔵ピット', pit.x, py + 120);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '11px sans-serif';
      ctx.fillText(`${pit.stored}/${pit.capacity}`, pit.x, py + 60);
    }

    // === SHIPPING BERTHS ===
    state.shippingBerths.forEach((berth, i) => {
      const bx = berth.x - BERTH_W / 2;
      const by = berth.y - 55;

      if (berth.processing) {
        const g = ctx.createRadialGradient(berth.x, berth.y, 5, berth.x, berth.y, 65);
        g.addColorStop(0, 'rgba(34,197,94,0.2)');
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.fillRect(bx - 20, by - 20, BERTH_W + 40, 170);
      }

      drawRoundRect(ctx, bx, by, BERTH_W, 110, 10);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = berth.processing ? '#22c55e' : '#475569';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Ship icon
      ctx.fillStyle = berth.processing ? '#22c55e' : '#64748b';
      ctx.font = '22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🚢', berth.x, berth.y + 8);

      // Progress bar
      if (berth.processing) {
        const pct = berth.shipProgress / 120;
        ctx.fillStyle = '#0f172a';
        drawRoundRect(ctx, bx + 5, by + 72, BERTH_W - 10, 10, 5);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        drawRoundRect(ctx, bx + 5, by + 72, (BERTH_W - 10) * pct, 10, 5);
        ctx.fill();
      }

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`バース ${i + 1}`, berth.x, by + 98);
    });

    // === CHUNKS ===
    state.chunks.forEach(chunk => {
      const isShipping = chunk.state === 'shipping';
      const isStored = chunk.state === 'stored';

      if (isStored) {
        // Draw small stored chunks inside pit
        ctx.fillStyle = chunk.color;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(chunk.x, chunk.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        return;
      }

      // Shadow
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 8;

      // Chunk body
      ctx.fillStyle = chunk.color;
      ctx.beginPath();
      ctx.arc(chunk.x, chunk.y, CHUNK_R, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;

      // Highlight
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.beginPath();
      ctx.arc(chunk.x - 3, chunk.y - 3, 4, 0, Math.PI * 2);
      ctx.fill();

      // Shipping pulse
      if (isShipping) {
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(chunk.x, chunk.y, CHUNK_R + 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Weight label
      if (!isStored) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${chunk.weight}t`, chunk.x, chunk.y + 3);
      }
    });

    // Section labels at top
    const sections = [
      { x: LAYOUT.MINE_X, label: '採掘エリア' },
      { x: LAYOUT.CRUSHER_X, label: '処理エリア' },
      { x: LAYOUT.PIT_X, label: '貯蔵エリア' },
      { x: LAYOUT.BERTH_X, label: '出荷エリア' },
    ];
    sections.forEach(s => {
      ctx.fillStyle = 'rgba(148,163,184,0.6)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.label, s.x, 20);
      ctx.strokeStyle = 'rgba(148,163,184,0.1)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      ctx.moveTo(s.x - 55, 0);
      ctx.lineTo(s.x - 55, H);
      ctx.stroke();
      ctx.setLineDash([]);
    });

  }, [state]);

  return (
    <canvas
      ref={canvasRef}
      width={760}
      height={CANVAS_H}
      className="w-full rounded-xl"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}
